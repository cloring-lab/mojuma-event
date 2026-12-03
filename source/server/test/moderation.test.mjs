import test from 'node:test';
import assert from 'node:assert/strict';
import { checkBody, MAX_LEN } from '../../dist/functions/_lib/moderation.js';

test('passes ordinary investing confessions, including market memes', () => {
  for (const t of ['엔비디아 3년째 들고 있는데 PER이 뭔지 몰라요', '물타기 하다가 계좌가 바다가 됐어요', '3배 레버리지 피바다 ㅋㅋ']) {
    assert.equal(checkBody(t).ok, true, t);
  }
});

test('does not flag innocent words that contain banned syllables', () => {
  for (const t of ['장 마감 시 발표되는 실적 보고 샀어요', '엔비디아 전성기 끝물에 샀어요', '차트 보지도 않고 샀어요', '한남동 사는 친구 말 듣고 샀어요']) {
    assert.equal(checkBody(t).ok, true, t);
  }
});

test('collapses whitespace and trims', () => {
  assert.equal(checkBody('  배당락일   다음 날 샀어요 ').text, '배당락일 다음 날 샀어요');
});

test('keeps line breaks as typed, tidying spaces around them', () => {
  assert.equal(checkBody('주식님\n저는 고백합니다').text, '주식님\n저는 고백합니다');
  assert.equal(checkBody('주식님  \r\n  저는\t고백합니다\n').text, '주식님\n저는 고백합니다');
});

test('squeezes blank lines and caps the number of lines', () => {
  assert.equal(checkBody('물렸다\n\n\n\n살려줘').text, '물렸다\n살려줘');
  assert.equal(checkBody('가\n나\n다\n라\n마\n바\n사').text, '가\n나\n다\n라\n마 바 사');
});

test('still catches banned words split across lines', () => {
  assert.equal(checkBody('개새\n끼 매수').ok, false);
});

test('blocks profanity even when split with spaces or symbols', () => {
  for (const t of ['아 씨발 또 물렸네', '시.발 진짜', '병*신 같은 매수', '개 새 끼', 'ㅅㅂ']) {
    assert.equal(checkBody(t).ok, false, t);
  }
});

test('blocks links and phone numbers', () => {
  for (const t of ['수익 인증 open.kakao.com/o/abc', '문의 010-1234-5678', 'www.scam.kr 가보세요']) {
    assert.equal(checkBody(t).ok, false, t);
  }
});

// 10/18 리딩방류는 금지어에서 빼고 AI 검수(ai_review.js)로 넘겼다 — 단어만으로는 막지 않는다
test('leaves reading-room words to the AI review', () => {
  assert.equal(checkBody('리딩방 들어오세요').ok, true);
});

test('enforces length limits', () => {
  assert.equal(checkBody('아').ok, false);
  assert.equal(checkBody('가'.repeat(MAX_LEN + 1)).ok, false);
  assert.equal(checkBody(42).ok, false);
});

test('blocks profanity hidden with invisible characters (10/23)', () => {
  for (const t of ['씨​발 물렸다', '병﻿신 매수', '씨‍⁠발']) {
    assert.equal(checkBody(t).ok, false, JSON.stringify(t));
  }
  assert.equal(checkBody('물렸다‮ㅋㅋ').text, '물렸다ㅋㅋ');
});
