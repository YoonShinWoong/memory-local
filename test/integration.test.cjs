'use strict';
const { test, after } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');
const { execFileSync } = require('node:child_process');

const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "memory-local test ' ")));
after(() => fs.rmSync(root, { recursive: true, force: true }));
process.env.HOME = process.env.USERPROFILE = root;
process.env.CLAUDE_CONFIG_DIR = path.join(root, '.claude');
process.env.CODEX_HOME = path.join(root, '.codex');
const app = require('../memory-local.cjs');
const script = path.resolve(__dirname, '../memory-local.cjs');
const cfg = app.fresh();
assert.equal(cfg.dir, path.join(root, '.shared-memory', 'local-records'));
const db = app.vault(cfg);

function file(name, contents) {
  const dest = path.join(root, name);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, contents);
  return dest;
}
function project(name) {
  const dir = path.join(root, name);
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}
function run(program, args, lang = 'en', input = '') {
  const inputPath = file('input.txt', input),
    outputPath = file('output.txt', '');
  const stdin = fs.openSync(inputPath, 'r'),
    stdout = fs.openSync(outputPath, 'w');
  try {
    execFileSync(program, args, {
      cwd: root,
      stdio: [stdin, stdout, 2],
      timeout: 10000,
      env: { ...process.env, MEMORY_LOCAL_LANG: lang },
    });
    return fs.readFileSync(outputPath, 'utf8');
  } finally {
    fs.closeSync(stdin);
    fs.closeSync(stdout);
  }
}
const shop = project('shop'),
  api = project('api');
app.addFolder(cfg, shop);
app.addFolder(cfg, api);

test('version matches package and demo never creates user configuration', () => {
  assert.equal(run(process.execPath, [script, '--version']).trim(), require('../package.json').version);
  assert.match(run(process.execPath, [script, 'demo']), /retry test is still pending/);
  assert.match(run(process.execPath, [script, 'demo'], 'ko'), /재시도 테스트/);
  for (const name of ['.shared-memory', '.claude', '.codex'])
    assert.equal(fs.existsSync(path.join(root, name)), false);
});

test('nested roots, disabled folders and same-name projects keep their boundaries', () => {
  const local = structuredClone(cfg);
  const nested = project('shop/child');
  const link = app.addFolder(local, nested);
  assert.equal(app.projectFor(local, nested), 'child');
  local.disabled.push(local.links.pop());
  assert.equal(app.projectFor(local, nested), undefined);
  assert.equal(app.addFolder(local, nested).name, link.name);
  assert.equal(app.addFolder(local, project('another/shop')).name, 'shop-2');
  assert.equal(app.projectFor(local, project('shop-backup')), undefined);
  assert.throws(() => app.addFolder(local, root));
});

test('import filters tool results, hidden text, private turns and unrelated roots, then deduplicates', async () => {
  const ts = '2025-01-01T00:00:00.000Z';
  const claude = (type, content, cwd = shop) => ({
    type,
    cwd,
    sessionId: 'a',
    timestamp: ts,
    message: { content },
  });
  const lines = (rows) => rows.map((r) => JSON.stringify(r)).join('\n');
  file(
    '.claude/projects/-shop/s.jsonl',
    lines([
      claude('user', 'Retry policy'),
      claude('assistant', [{ type: 'tool_use', name: 'example' }]),
      claude('user', [{ type: 'tool_result', content: 'excluded' }]),
      claude('assistant', [
        { type: 'thinking', thinking: 'excluded' },
        { type: 'text', text: 'Retry twice' },
      ]),
      claude('user', '[private] Ignore me'),
      claude('assistant', 'excluded'),
      claude('user', 'Different project', project('outside')),
      claude('assistant', 'excluded'),
    ]),
  );
  file(
    '.codex/sessions/2025/01/01/a.jsonl',
    lines([
      { type: 'session_meta', payload: { cwd: api, id: 'b' } },
      { type: 'event_msg', payload: { type: 'user_message', message: 'Upload policy' }, timestamp: ts },
      { type: 'event_msg', payload: { type: 'agent_message', message: 'excluded', phase: 'commentary' } },
      { type: 'event_msg', payload: { type: 'task_complete', last_agent_message: 'Use small batches' } },
    ]) + '\n{',
  );
  assert.ok(app.discover().includes(shop));
  for (let i = 0; i < 2; i++) await app.backfill(cfg, db, ['shop', 'api']);
  const { rows } = db.records(['shop', 'api']);
  assert.equal(rows.length, 2);
  assert.doesNotMatch(JSON.stringify(rows), /excluded/);
  assert.ok(rows.some((r) => r.answer === 'Retry twice'));
  assert.ok(rows.some((r) => r.answer === 'Use small batches'));
  const event = { hook_event_name: 'UserPromptSubmit', cwd: api, session_id: 'x', turn_id: 't' };
  assert.deepEqual(app.hook(cfg, db, 'codex', { ...event, prompt: '[memory:current] Retry' }), {});
  const hit = app.hook(cfg, db, 'codex', { ...event, prompt: '[memory:shop] Retry' });
  assert.match(hit.hookSpecificOutput.additionalContext, /Retry twice/);
});

test('settings errors cause no partial install, updates preserve other hooks and uninstall is reversible', () => {
  const original = {
    model: 'example',
    hooks: { Stop: [{ hooks: [{ type: 'command', command: 'echo existing' }] }] },
  };
  const claude = file('.claude/settings.json', JSON.stringify(original));
  const codex = file('.codex/hooks.json', '{');
  assert.throws(() => app.configure(true));
  assert.equal(fs.readFileSync(claude, 'utf8'), JSON.stringify(original));
  fs.writeFileSync(codex, '{}');
  file('.shared-memory/config.json', JSON.stringify(cfg));
  app.configure(true);
  app.configure(true);
  assert.deepEqual(
    app.installed().map((x) => x[1]),
    [2, 2],
  );
  const settings = JSON.parse(fs.readFileSync(claude));
  assert.equal(settings.hooks.Stop.length, 2);
  const installed = path.join(root, '.shared-memory', 'app', 'memory-local.cjs');
  assert.deepEqual(fs.readFileSync(installed), fs.readFileSync(script));
  const event = {
    hook_event_name: 'UserPromptSubmit',
    cwd: shop,
    session_id: 'test',
    prompt: '[private] Example',
  };
  const cmd = settings.hooks.UserPromptSubmit[0].hooks[0].command;
  const wrapper = { type: 'command', command: 'wrapper ' + cmd };
  settings.hooks.Stop[0].hooks.push(wrapper);
  original.hooks.Stop[0].hooks.push(wrapper);
  fs.writeFileSync(claude, JSON.stringify(settings));
  const out =
    process.platform === 'win32'
      ? run(process.execPath, [installed, 'hook', 'claude'], 'en', JSON.stringify(event))
      : run('sh', ['-c', cmd], 'en', JSON.stringify(event));
  assert.deepEqual(JSON.parse(out), {});
  app.configure(false);
  assert.deepEqual(JSON.parse(fs.readFileSync(claude)), original);
  assert.deepEqual(
    app.installed().map((x) => x[1]),
    [0, 0],
  );
  assert.equal(db.records(['shop']).errors, 0);
});

test('pending turns cannot be paired with an answer from a different project', () => {
  const common = { session_id: 'parallel', turn_id: 't1' };
  app.hook(cfg, db, 'codex', {
    ...common,
    hook_event_name: 'UserPromptSubmit',
    cwd: shop,
    prompt: 'Sample task',
  });
  app.hook(cfg, db, 'codex', {
    ...common,
    hook_event_name: 'Stop',
    cwd: api,
    last_assistant_message: 'mismatch',
  });
  assert.ok(!JSON.stringify(db.records(['shop', 'api'])).includes('mismatch'));
});

test('package whitelist and lifecycle scripts protect the installation boundary', () => {
  const pkg = require('../package.json');
  assert.deepEqual(pkg.files.slice().sort(), [
    'CONTRIBUTING.md',
    'LICENSE',
    'README.ko.md',
    'SECURITY.md',
    'assets',
    'memory-local.cjs',
  ]);
  for (const event of ['preinstall', 'install', 'postinstall', 'prepare'])
    assert.equal(pkg.scripts[event], undefined);
});
