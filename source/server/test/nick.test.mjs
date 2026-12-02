import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkNick, nickFromSeed, NICK_ADJ, NICK_FOODS } from '../../dist/functions/_lib/moderation.js';

test('매매 습관 + 음식 이름 조합 256개는 전부 받는다', () => {
  for (const a of NICK_ADJ) for (const f of NICK_FOODS) assert.deepEqual(checkNick(a + f), { ok: true, nick: a + f });
});

test('앞뒤 공백은 정리해서 받는다', () => {
  assert.deepEqual(checkNick(' 숏신사문어회 '), { ok: true, nick: '숏신사문어회' });
});

test('조합에 없는 이름은 전부 거절 — 직접 지은 이름, 욕, 사칭, 전화번호', () => {
  for (const nick of ['물타는 회피자', 'Tesla존버', '시발회피자', '운영자', 'GMC 관리자', '01012345678', '숏신사', '문어회', '숏신사 문어회'])
    assert.equal(checkNick(nick).ok, false, nick);
});

test('문자열이 아니면 거절', () => {
  assert.equal(checkNick(null).ok, false);
  assert.equal(checkNick(42).ok, false);
});

test('닉네임 없이 온 글은 씨앗으로 고정된 조합 닉네임을 받는다', () => {
  const a = nickFromSeed('deviceA');
  assert.equal(nickFromSeed('deviceA'), a);
  assert.ok(checkNick(a).ok);
  assert.ok(checkNick(nickFromSeed('#12')).ok);
});
