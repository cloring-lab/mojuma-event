// AI 검사가 늦거나 고장 나면 unchecked — index.js는 이걸 받으면 글을 받지 않고 5초 뒤 다시를 안내한다(11/19)
import test from 'node:test';
import assert from 'node:assert/strict';
import { reviewBody, REVIEW_TIMEOUT_MS } from '../../dist/functions/_lib/ai_review.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const fakeAI = (fn) => ({ AI: { run: fn } });

test('AI 답대로 통과·차단', async () => {
  assert.equal((await reviewBody(fakeAI(async () => ({ response: '{"block": false, "reason": "ok"}' })), '테슬라 물렸다')).verdict, 'pass');
  assert.deepEqual(await reviewBody(fakeAI(async () => ({ response: '{"block": true, "reason": "욕설"}' })), 'x'), { verdict: 'block', reason: '욕설' });
});

test('시간 초과·예외·해석 불가·연결 없음은 모두 unchecked', async () => {
  const slow = fakeAI(async () => { await sleep(REVIEW_TIMEOUT_MS + 300); return { response: '{"block": false}' }; });
  for (const env of [slow, fakeAI(async () => { throw new Error('boom'); }), fakeAI(async () => ({ response: '모르겠어요' })), {}]) {
    assert.equal((await reviewBody(env, '테슬라 물렸다')).verdict, 'unchecked');
  }
});
