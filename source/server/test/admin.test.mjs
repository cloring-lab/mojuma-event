import test from 'node:test';
import assert from 'node:assert/strict';
import { isAdmin } from '../../dist/functions/api/confess/admin.js';

const req = (auth) => new Request('https://x.test/api/confess/admin', { headers: auth ? { authorization: auth } : {} });

test('맞는 열쇠만 통과', async () => {
  assert.equal(await isAdmin(req('Bearer k3y-long'), 'k3y-long'), true);
  assert.equal(await isAdmin(req('Bearer k3y-lonG'), 'k3y-long'), false);
  assert.equal(await isAdmin(req(''), 'k3y-long'), false);
});

test('비밀값이 없으면 빈 열쇠도 거절 — 관리 기능이 닫힌다', async () => {
  assert.equal(await isAdmin(req('Bearer '), ''), false);
  assert.equal(await isAdmin(req('Bearer '), undefined), false);
});
