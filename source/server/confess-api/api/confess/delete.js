// POST /api/confess/delete  {"id": 12}  → 내가 쓴 고백 지우기(11/25)
// 같은 기기(gmc_dev 쿠키 → owner 표식)에서 쓴 글만. 줄은 지우지 않고 hidden = 3(작성자 삭제)으로 남긴다 —
// 관리자 삭제(2)와 같은 이유(분쟁 때 근거). 목록·개수는 hidden = 0만 세므로 바로 빠진다
import { DEV_COOKIE, readCookie, siteOf, json, sameOrigin, ownerOf } from '../../_lib/confess.js';

export const HIDDEN_BY_AUTHOR = 3;

export async function onRequestPost({ request, env }) {
  if (!sameOrigin(request)) return json({ error: 'forbidden' }, 403);
  let payload;
  try {
    payload = await request.json();
  } catch {
    return json({ error: '잘못된 요청이에요' }, 400);
  }
  const id = Number(payload?.id);
  if (!Number.isInteger(id) || id <= 0) return json({ error: '잘못된 요청이에요' }, 400);
  try {
    const owner = await ownerOf(env.HASH_SECRET, readCookie(request, DEV_COOKIE));
    if (!owner) return json({ error: '이 기기에서 쓴 고백만 지울 수 있어요' }, 403);
    const row = await env.DB
      .prepare(`UPDATE confess_posts SET hidden = ${HIDDEN_BY_AUTHOR} WHERE id = ?1 AND site = ?2 AND owner = ?3 AND hidden = 0 RETURNING id`)
      .bind(id, siteOf(new URL(request.url)), owner).first();
    if (!row) return json({ error: '이 기기에서 쓴 고백만 지울 수 있어요' }, 403);
    return json({ deleted: row.id });
  } catch (err) {
    console.error('confess delete failed', err);
    return json({ error: '지우지 못했어요. 잠시 후 다시 해주세요' }, 500);
  }
}
