'use strict';
const { test, after } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');

const home = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'memory-codex-')));
after(() => fs.rmSync(home, { recursive: true, force: true }));
process.env.HOME = process.env.USERPROFILE = home;
process.env.CLAUDE_CONFIG_DIR = path.join(home, '.claude');
process.env.CODEX_HOME = path.join(home, '.codex');
const app = require('../memory-local.cjs');
const cfg = app.fresh();
const db = app.vault(cfg);
const cwd = path.join(home, 'shop');
const folder = path.join(home, '.codex', 'sessions', '2026', '01', '02');
fs.mkdirSync(cwd);
fs.mkdirSync(folder, { recursive: true });
app.addFolder(cfg, cwd);
const saved = () =>
  db
    .records(['shop'])
    .rows.map((r) => [r.question, r.answer])
    .sort();

const event = (turn_id, type, fields) => ({ type: 'event_msg', payload: { turn_id, type, ...fields } });
const user = (id, text) =>
  event(id, 'item_completed', {
    thread_id: 's',
    item: {
      type: 'UserMessage',
      content: [
        { type: 'text', text },
        { type: 'image', text: 'excluded' },
      ],
    },
  });
const agent = (id, text, phase = 'final_answer') =>
  event(id, 'item_completed', {
    thread_id: 's',
    item: {
      type: 'AgentMessage',
      phase,
      content: [
        { type: 'Text', text },
        { type: 'Reasoning', text: 'excluded' },
      ],
    },
  });
const done = (id, last_agent_message) => event(id, 'task_complete', { last_agent_message });

async function imported(events) {
  const rows = [{ type: 'session_meta', payload: { id: 's', cwd } }, ...events];
  fs.writeFileSync(
    path.join(folder, 'rollout.jsonl'),
    rows
      .map((row, i) => JSON.stringify({ ...row, timestamp: new Date(1700000000000 + i).toISOString() }))
      .join('\n'),
  );
  await app.backfill(cfg, db, ['shop']);
  return saved();
}

test('Codex item_completed imports native user text and final answers once', async () => {
  const events = [
    event('a', 'task_started'),
    { type: 'turn_context', payload: { turn_id: 'a', cwd } },
    { type: 'response_item', payload: { type: 'message', role: 'user', content: 'excluded' } },
    user('a', '매실청 포장 단위는?'),
    agent('a', 'excluded', 'commentary'),
    event('a', 'item_completed', { item: { type: 'ToolResult', content: 'excluded' } }),
    agent('a', '상자당 6병'),
    done('a'),
    user('b', 'Archive policy'),
    done('b', 'After 90 days'),
    user('c', '[비공개] 저장하지 마'),
    done('c', 'excluded'),
    event('d', 'user_message', { message: 'Batch size' }),
    user('d', 'Batch size'),
    agent('d', '50'),
    done('d', '50'),
  ];
  const expected = [
    ...saved(),
    ['Archive policy', 'After 90 days'],
    ['Batch size', '50'],
    ['매실청 포장 단위는?', '상자당 6병'],
  ].sort();
  assert.deepEqual(await imported(events), expected);
  assert.ok(app.discover().includes(cwd));
  assert.deepEqual(await imported(events), expected);
});

test('incomplete or mismatched Codex items cannot overwrite or join other turns', async () => {
  const events = [
    user('e', 'excluded'),
    agent('e', 'excluded'),
    event('e', 'turn_aborted'),
    done('e', 'excluded'),
    user('f', 'excluded'),
    agent('foreign', 'excluded'),
    done('foreign', 'excluded'),
    agent('f', 'excluded', 'commentary'),
    done('f'),
    user('g', 'excluded'),
    event('g', 'item_completed', { thread_id: 'foreign', item: agent('g', 'excluded').payload.item }),
    done('g'),
    user('h', '[private] excluded'),
    user('h', 'steering text'),
    done('h', 'excluded'),
    user('i', 'excluded'),
    agent('i', 'excluded'),
    event('j', 'task_started'),
    done('j', 'excluded'),
    user('k', 'excluded'),
    agent('k', 'excluded'),
  ];
  const existing = saved();
  assert.deepEqual(await imported(events), existing);
});

test('a fresh turn can follow an abort and legacy files can end with an id-less answer', async () => {
  const events = [
    user('l', 'excluded'),
    event('l', 'turn_aborted'),
    user('m', 'Branch name'),
    done('m', 'main'),
    event(undefined, 'user_message', { message: 'Release' }),
    event(undefined, 'agent_message', { message: 'Friday', phase: 'final_answer' }),
  ];
  const expected = [...saved(), ['Branch name', 'main'], ['Release', 'Friday']].sort();
  assert.deepEqual(await imported(events), expected);
});
