import test from 'node:test';
import assert from 'node:assert/strict';
import { ownerOf } from '../../dist/functions/_lib/confess.js';

test('같은 기기는 늘 같은 작성자 표식, 다른 기기는 다르다', async () => {
  const a1 = await ownerOf('s3cret', 'deviceA');
  const a2 = await ownerOf('s3cret', 'deviceA');
  const b = await ownerOf('s3cret', 'deviceB');
  assert.equal(a1, a2);
  assert.notEqual(a1, b);
  assert.equal(a1.length, 16);
});

test('기기 쿠키가 없으면 표식도 없다 — 아무 글이나 지울 수 없게', async () => {
  assert.equal(await ownerOf('s3cret', ''), null);
  assert.equal(await ownerOf('s3cret', undefined), null);
});

test('비밀값이 없으면 실패한다', async () => {
  await assert.rejects(() => ownerOf('', 'deviceA'));
});
