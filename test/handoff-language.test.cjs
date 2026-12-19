'use strict';
const { test, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'memory-local-language-')));
after(() => fs.rmSync(root, { recursive: true, force: true }));
process.env.HOME = process.env.USERPROFILE = root;
process.env.CLAUDE_CONFIG_DIR = path.join(root, '.claude');
process.env.CODEX_HOME = path.join(root, '.codex');
const { fresh, addFolder, vault, hook } = require('../memory-local.cjs');
const cfg = fresh();
const cwd = path.join(root, 'shop');
fs.mkdirSync(cwd);
addFolder(cfg, cwd);
const db = vault(cfg);

function ask(prompt) {
  const result = hook(cfg, db, 'codex', {
    cwd,
    session_id: 'new',
    turn_id: 'turn',
    hook_event_name: 'UserPromptSubmit',
    prompt,
  });
  return result.hookSpecificOutput?.additionalContext || '';
}

for (const [question, answer, age] of [
  ['로그인 오류 수정', '쿠키 설정 점검', 20000],
  ['결제 중복 방지 작업 계획은?', '재시도 테스트만 남았어요.', 10000],
]) {
  db.save({
    project: 'shop',
    cwd,
    source: 'claude',
    session: db.session('claude', question),
    time: Date.now() - age,
    question,
    answer,
  });
}

test('short Korean requests with polite or conversational endings resume the current task', () => {
  for (const prompt of [
    '이어서 해볼래?',
    '이어서 진행 부탁드립니다',
    '다음 단계로 넘어가자',
    '방금 하던 거 끝내 줘',
    '이어가 볼까?',
    '계속 ㄱㄱ',
    '이어서 해 주세요.',
  ]) {
    assert.match(ask(prompt), /재시도 테스트/, prompt);
  }
});

test('a specific topic still uses keyword search even with a continuation cue and request ending', () => {
  for (const prompt of [
    '계속 로그인이 실패해',
    '이어서 로그인 해볼래?',
    '다음 단계로 로그인 진행 부탁드립니다',
  ]) {
    const context = ask(prompt);
    assert.match(context, /쿠키 설정/, prompt);
    assert.doesNotMatch(context, /재시도 테스트/, prompt);
  }
  for (const prompt of ['이어서 배송비 해볼래?', '계속 오류 확인 부탁드립니다', '새 주제 이어서 해볼래?']) {
    assert.equal(ask(prompt), '', prompt);
  }
});
