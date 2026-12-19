'use strict';
const { test, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const home = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'memory-continuity-')));
after(() => fs.rmSync(home, { recursive: true, force: true }));
process.env.HOME = process.env.USERPROFILE = home;
process.env.CLAUDE_CONFIG_DIR = path.join(home, '.claude');
process.env.CODEX_HOME = path.join(home, '.codex');
const app = require('../memory-local.cjs');

function setup() {
  const root = fs.mkdtempSync(path.join(home, 'case-'));
  const cfg = app.fresh();
  cfg.dir = path.join(root, 'storage', 'records');
  const shop = path.join(root, 'shop');
  const client = path.join(shop, 'client');
  const portal = path.join(root, 'portal');
  fs.mkdirSync(client, { recursive: true });
  fs.mkdirSync(portal);
  for (const dir of [shop, portal]) app.addFolder(cfg, dir);
  const db = app.vault(cfg);
  let time = Date.now() - 90000;
  function put(question, answer, extra = {}) {
    return db.save({
      project: 'shop',
      cwd: shop,
      source: 'claude',
      session: db.session('claude', 'old'),
      question,
      answer,
      time: (time += 1000),
      ...extra,
    });
  }
  let id = 0;
  function ask(cwd, prompt, answer, source = 'codex') {
    const key = String(++id);
    const params = { cwd, session_id: key, turn_id: key, prompt_id: key };
    const res = app.hook(cfg, db, source, { ...params, hook_event_name: 'UserPromptSubmit', prompt });
    if (answer)
      app.hook(cfg, db, source, { ...params, hook_event_name: 'Stop', last_assistant_message: answer });
    const raw = res.hookSpecificOutput?.additionalContext;
    return raw ? JSON.parse(raw.split('\n').at(-1)) : [];
  }
  return { cfg, db, put, ask, shop, portal, client };
}

test('the last adjacent correction wins without repeating the superseded answer', () => {
  const { db, put, ask, shop } = setup();
  const question = '로그인 토큰 만료시간은 얼마로 할까?';
  put(question, '30분으로 정했어요.');
  put('아니, 5분으로 줄이자', '5분으로 변경했습니다.');
  db.lookup(['shop'], [], true);
  put('그럼 3분으로 줄여줘', '3분으로 설정했어요.');
  const hits = ask(shop, '로그인 토큰 만료시간 몇 분으로 정했지?');
  assert.equal(hits.length, 1);
  assert.equal(hits[0].revisesQuestion, question);
  assert.equal(hits[0].answer, '3분으로 설정했어요.');
  assert.doesNotMatch(JSON.stringify(hits), /30분|5분/);
  const manual = app.retrieve(db, ['shop'], '토큰', { manual: true });
  assert.equal(app.snippets(db, manual)[0].answer, hits[0].answer);
});

test('a new topic, different directory or long pause breaks a correction chain', () => {
  const { put, ask, shop, client } = setup();
  put('Login timeout policy', '30 minutes');
  put('Background sync interval', '20 minutes');
  put('Actually, make it 5 minutes', '5 minutes');
  put('Image refresh', '2 minutes');
  put('Make it 7 minutes', '7 minutes', { cwd: client });
  put('Archive delay', 'One hour', { time: Date.now() - 3 * 3600e3, session: 'archive' });
  put('Make it 8 minutes', '8 minutes', { session: 'archive' });
  assert.equal(ask(shop, 'Login timeout')[0].answer, '30 minutes');
  assert.equal(ask(shop, 'Background sync')[0].answer, '5 minutes');
  assert.equal(ask(shop, 'Image refresh')[0].answer, '2 minutes');
  assert.equal(ask(shop, 'Archive delay')[0].answer, 'One hour');
});

test('one shared keyword is insufficient across projects unless one was named', () => {
  const { put, ask, portal } = setup();
  put('로그인 토큰 만료시간', '30분');
  for (const q of [
    '로그인 버튼 만들어줘',
    '로그인 버튼 색 바꿔줘',
    '로그인 버튼 어떻게 정했지?',
    'Build login button',
  ]) {
    assert.deepEqual(ask(portal, q), []);
  }
  for (const q of ['shop 프로젝트에서 로그인', '[기억:shop] 로그인', '로그인 토큰', 'login ttl']) {
    assert.equal(ask(portal, q)[0].answer, '30분');
  }
});

test('switching tools more than once keeps the original task within two excerpts', () => {
  const { put, ask, shop, db } = setup();
  put('회원가입 페이지를 만들자', '가입 페이지를 만들고 테스트한 뒤 배포해요.');
  const received = ask(shop, '그거 이어서 해줘', '테스트를 마쳤고 배포만 남았어요.');
  assert.match(received[0].question, /회원가입/);
  db.lookup(['shop'], [], true);
  const next = ask(shop, '이어서 계속해줘', undefined, 'claude');
  assert.equal(next.length, 2);
  assert.match(next[0].answer, /배포만/);
  assert.match(next[1].question, /회원가입/);
  assert.equal(ask(shop, '코덱스에서 하던 거 이어서 해줘', undefined, 'claude').length, 1);
});

test('warm indexes and handoff links respect a folder split and disconnection', () => {
  const { cfg, db, put, ask, shop, client, portal } = setup();
  put('산호초 계약 일정', '산호초 계약은 12일', { cwd: client });
  ask(shop, '그거 이어서 해줘', '다음 작업은 검수');
  db.lookup(['shop'], [], true);
  assert.match(JSON.stringify(ask(shop, '이어서 해줘')), /산호초/);
  const child = app.addFolder(cfg, client);
  assert.deepEqual(ask(shop, '[기억:현재] 산호초'), []);
  cfg.disabled.push(child);
  cfg.links = cfg.links.filter((l) => l !== child);
  assert.deepEqual(ask(client, '산호초 계약'), []);
  assert.deepEqual(ask(shop, '[기억:현재] 산호초'), []);
  assert.deepEqual(ask(portal, '산호초 계약 일정'), []);
  assert.doesNotMatch(JSON.stringify(ask(shop, '그거 이어서 해줘')), /산호초/);
  assert.deepEqual(app.retrieve(db, ['shop'], '산호초', { manual: true }), []);
  const state = db.records(['shop']);
  assert.equal(state.hidden, 1);
  assert.equal(state.rows.length, 1);
});

test('legacy records with ambiguous origins stay hidden until matched by a transcript', async () => {
  const { cfg, db, put, ask, shop, client } = setup();
  const question = '기존 배송 정책',
    answer = '배송은 화요일';
  put(question, answer, { cwd: undefined });
  put('기존 환불 정책', '환불은 금요일', { cwd: undefined });
  db.lookup(['shop'], [], true);
  assert.match(ask(shop, '배송')[0].answer, /화요일/);
  app.addFolder(cfg, client);
  assert.equal(db.records(['shop']).hidden, 2);
  assert.deepEqual(ask(shop, '배송'), []);
  const dir = path.join(process.env.CLAUDE_CONFIG_DIR, 'projects', 'test');
  fs.mkdirSync(dir, { recursive: true });
  const rows = [
    ['user', question],
    ['assistant', answer],
  ].map(([type, content]) =>
    JSON.stringify({
      type,
      cwd: shop,
      sessionId: 'old',
      message: { content },
      timestamp: '2026-01-01T00:00:00Z',
    }),
  );
  fs.writeFileSync(path.join(dir, 'test.jsonl'), rows.join('\n'));
  await app.backfill(cfg, db, ['shop']);
  assert.equal(db.records(['shop']).hidden, 1);
  assert.equal(db.records(['shop']).rows.length, 1);
  assert.match(ask(shop, '배송')[0].answer, /화요일/);
  assert.deepEqual(ask(shop, '환불'), []);
});

test('a new topic replaces the previous subject on subsequent handoffs', () => {
  const { put, ask, shop } = setup();
  put('사이드바 색 바꾸기', '남색으로 결정');
  put('새 주제, 회원가입 화면 만들어줘', '가입 화면 테스트가 남았어요.');
  const first = ask(shop, '이어서 해줘', '테스트를 마쳤습니다.');
  assert.doesNotMatch(JSON.stringify(first), /사이드바/);
  const next = ask(shop, '그거 이어서 해줘', undefined, 'claude');
  assert.match(JSON.stringify(next), /회원가입/);
  assert.doesNotMatch(JSON.stringify(next), /사이드바/);
});

test('a correction remains attached to the original question across two handoffs', () => {
  const { put, ask, shop } = setup();
  put('로그인 토큰 만료시간은?', '30분으로 정했어요.');
  put('아니, 5분으로 줄이자', '5분으로 변경했습니다.');
  const first = ask(shop, '그거 이어서 해줘', '테스트를 마쳤습니다.');
  const next = ask(shop, '이어서 해볼래?', undefined, 'claude');
  for (const hits of [first, next]) {
    assert.match(JSON.stringify(hits), /로그인 토큰/);
    assert.match(JSON.stringify(hits), /5분으로/);
    assert.doesNotMatch(JSON.stringify(hits), /30분/);
  }
});

test('a one-syllable lock term and TTL can still establish a cross-project match', () => {
  const { put, ask, portal } = setup();
  put('결제 분산락을 정했지?', '락 만료시간은 30초입니다.');
  for (const q of ['락 만료시간은 어떻게 할까?', '락의 만료시간', 'lock ttl']) {
    assert.equal(ask(portal, q)[0].answer, '락 만료시간은 30초입니다.');
  }
  assert.deepEqual(ask(portal, '세션 만료시간'), []);
});
