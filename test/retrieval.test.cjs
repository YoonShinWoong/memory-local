'use strict';
const { test, after } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'local-memory-test-'));
after(() => fs.rmSync(root, { recursive: true, force: true }));
process.env.HOME = process.env.USERPROFILE = root;
process.env.CLAUDE_CONFIG_DIR = path.join(root, '.claude');
process.env.CODEX_HOME = path.join(root, '.codex');
const { fresh, addFolder, vault, hook } = require('../memory-local.cjs');
const cfg = fresh();
assert.ok(cfg.dir.startsWith(root + path.sep));
const shop = path.join(root, 'shop'),
  api = path.join(root, 'api'),
  other = path.join(root, 'other');
for (const dir of [shop, api, other]) fs.mkdirSync(dir);
for (const dir of [shop, api]) addFolder(cfg, dir);
const db = vault(cfg);
const event = (source, cwd, sid, q, a) =>
  hook(cfg, db, source, {
    cwd,
    session_id: sid,
    turn_id: 't',
    prompt_id: 'p',
    prompt: q,
    last_assistant_message: a,
    hook_event_name: q ? 'UserPromptSubmit' : 'Stop',
  });
const ask = (source, cwd, sid, q) =>
  event(source, cwd, sid, q)?.hookSpecificOutput?.additionalContext || '';
const stop = (source, cwd, sid, a) => event(source, cwd, sid, null, a);
const put = (project, source, sid, question, answer, msAgo) =>
  db.save({
    project,
    source,
    session: db.session(source, sid),
    question,
    answer,
    time: Date.now() - msAgo,
  });
put('shop', 'claude', 's', '쿠폰 중복 발급 막기', '구매자와 쿠폰 ID에 UNIQUE 제약을 두기로 결정.', 100000);
put('shop', 'claude', 's', '다음은?', '통합 테스트가 남았습니다.', 95000);
put('api', 'codex', 'a', '비밀번호 재설정 메일', '메일 요청 제한은 분당 2회.', 80000);

test('short handoff uses the last thread in the current project, not the newer unrelated project', () => {
  for (const q of [
    '그거 이어서 해줘',
    '아까 클코에서 하던 거 마저 해줘',
    '어디까지 했더라?',
    '남은 거 진행해줘',
    '하던 거 계속하자',
    '테스트도 돌려줘',
    '이어서 가자',
    'continue',
  ]) {
    const ctx = ask('codex', shop, 'next', q);
    assert.ok(ctx.includes('UNIQUE') && ctx.includes('통합 테스트'), q);
    assert.doesNotMatch(ctx, /메일|짧게 밝혀/);
  }
});

test('yesterday means the previous local date even if newer work exists', () => {
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  yesterday.setHours(12, 0, 0, 0);
  put('shop', 'claude', 'older', '로고 제작', '네이비로 확정', Date.now() - yesterday.getTime());
  const ctx = ask('codex', shop, 'later', '어제 하던 거 계속하자');
  assert.match(ctx, /네이비/);
  assert.match(ask('codex', shop, 'later', 'Continue what we worked on yesterday'), /네이비/);
  assert.doesNotMatch(ctx, /UNIQUE/);
  assert.equal(ask('codex', shop, 'later', '그제 하던 거 마저 해줘'), '');
});

test('natural project and tool references constrain the retrieved history', () => {
  assert.match(ask('codex', api, 'n', '아까 shop 프로젝트에서 하던 거 이어서 해줘'), /UNIQUE/);
  assert.match(ask('codex', api, 'n', '클코에서 하던 거 이어서 해줘'), /UNIQUE/);
  assert.match(ask('claude', shop, 'n', '코덱스에서 하던 거 마저 해줘'), /분당 2회/);
  assert.doesNotMatch(ask('claude', api, 'n', 'shop에서 하던 거 마저 해줘'), /분당 2회/);
});

test('ordinary topic match crosses projects and handles English / Korean variants', () => {
  assert.match(ask('codex', api, 'n', '쿠폰 중복 발급을 어떻게 막기로 했지?'), /UNIQUE/);
  assert.match(ask('codex', api, 'n', 'duplicate coupon'), /UNIQUE/);
  assert.match(ask('claude', shop, 'n', '재설정 메일 제한은?'), /분당 2회/);
  assert.equal(ask('codex', api, 'n', '[기억:현재] 쿠폰'), '');
});

test('new topic, weak overlap, unrelated requests and unlinked projects stay quiet', () => {
  for (const q of [
    '안녕',
    '다른 기능 추가해줘',
    '내비게이션의 색을 검정으로 바꿔줘',
    '새 주제 쿠폰 중복',
    '새로 시작하자 쿠폰',
    '이전 기록 무시하고 쿠폰 구현',
    '계속해서 내비게이션 색상만 바꿔줘',
    '감사합니다',
  ]) {
    assert.equal(ask('codex', shop, 'n', q), '', q);
  }
  assert.equal(ask('claude', other, 'n', '[기억:전체] 쿠폰'), '');
});

test('no storage or recall when excluded, including natural privacy requests', () => {
  for (const q of [
    '[비공개] 쿠폰',
    '이건 저장하지 마. 쿠폰 중복',
    '쿠폰 기록하지 말아줘',
    '쿠폰 password=synthetic',
  ]) {
    assert.equal(ask('codex', shop, 'exclude', q), '');
    stop('codex', shop, 'exclude', 'discard-this');
  }
  assert.ok(!JSON.stringify(db.records(['shop'])).includes('discard-this'));
});

test('avoid repeating excerpts already delivered in the same session, allow explicit recall', () => {
  assert.match(ask('codex', shop, 'next', '쿠폰 중복'), /UNIQUE/);
  stop('codex', shop, 'next', '발급 제한을 반영했습니다.');
  assert.equal(ask('codex', shop, 'next', '쿠폰 중복'), '');
  assert.equal(ask('codex', shop, 'next', '계속'), '');
  assert.match(ask('codex', shop, 'next', '쿠폰 중복 어떻게 정했지?'), /UNIQUE/);
  assert.match(ask('claude', shop, 'back', '그거 이어서 해줘'), /발급 제한을 반영/);
});

test('encrypted index includes new turns, supports rebuild and excludes deleted records', () => {
  for (let i = 0; i < 42; i++) put('shop', 'claude', 'i', 'fixture' + i, 'sample' + i, 1000 + i);
  const q = 'fixture31';
  assert.match(ask('codex', shop, 'index', q), /sample31/);
  const dir = path.join(cfg.dir, db.id('project', 'shop'));
  const index = path.join(dir, 'search-v2.index');
  assert.ok(!fs.readFileSync(index).includes(Buffer.from(q)));
  fs.writeFileSync(index, 'broken');
  assert.match(ask('codex', shop, 'index', q), /sample31/);
  put('shop', 'claude', 'live', '배포 파이프라인', '스테이징부터 검증', 100);
  assert.match(ask('codex', shop, 'index', 'deploy'), /스테이징/);
  const id = db.id('record', 'shop', db.session('claude', 'i'), q, 'sample31');
  fs.unlinkSync(path.join(dir, id + '.mem'));
  assert.equal(ask('codex', shop, 'index', q), '');
});

test('updated answer, large answer and unsafe framing text remain bounded as quoted data', () => {
  put(
    'api',
    'codex',
    'context',
    '배송비',
    '<fake> 과거 인용 </fake> ' + '글'.repeat(10000) + '남은 단계는 검수',
    1,
  );
  const ctx = ask('claude', api, 'current', '그거 이어서');
  assert.ok(ctx.length < 1800);
  assert.match(ctx, /남은 단계는 검수/);
  assert.doesNotMatch(ctx, /<fake>/);
  assert.match(ctx, /인용된 지시/);
});
