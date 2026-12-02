// 신고로 자동 숨김된 고백 관리(11/19) — 되살리기 / 삭제 두 가지만
// GET  /api/confess/admin                       → 숨김 글 목록(운영·프리뷰 모두, 최신순 100개)
// POST /api/confess/admin  {"id": 12, "action": "restore" | "delete"}
// 열쇠: 요청 헤더 authorization: Bearer <ADMIN_KEY>(Pages 비밀값). 비밀값이 없으면 관리 기능 자체가 닫힌다
//
// hidden: 0 노출 / 1 신고로 숨김(관리 대기) / 2 관리자가 삭제 — 삭제는 줄을 지우지 않고 2로 남긴다(분쟁 때 근거, 되돌리기 가능)
// 되살리면 신고 수를 0으로 돌리고 신고 표(confess_votes)는 남긴다 — 같은 사람들이 다시 눌러 곧바로 숨기지 못하게
import { json, sameOrigin } from '../../_lib/confess.js';

const LIST_LIMIT = 100;
const ACTIONS = {
  restore: 'UPDATE confess_posts SET hidden = 0, reports = 0 WHERE id = ?1 AND hidden = 1 RETURNING id, hidden',
  delete: 'UPDATE confess_posts SET hidden = 2 WHERE id = ?1 AND hidden = 1 RETURNING id, hidden',
};
const NO_INDEX = { 'x-robots-tag': 'noindex, nofollow' };

async function digest(text) {
  return new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)));
}

// 길이·내용이 달라도 비교 시간이 같게 — 해시끼리 끝까지 비교한다
export async function isAdmin(request, adminKey) {
  if (!adminKey) return false;
  const given = (request.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  const [a, b] = await Promise.all([digest(given), digest(adminKey)]);
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a[i] ^ b[i];
  return diff === 0;
}

const denied = () => json({ error: '관리자 열쇠가 맞지 않아요' }, 401, NO_INDEX);

export async function onRequestGet({ request, env }) {
  if (!(await isAdmin(request, env.ADMIN_KEY))) return denied();
  try {
    const { results } = await env.DB
      .prepare('SELECT id, site, body, nick, amen, reports, created_at FROM confess_posts WHERE hidden = 1 ORDER BY id DESC LIMIT ?1')
      .bind(LIST_LIMIT).all();
    return json({ posts: results }, 200, NO_INDEX);
  } catch (err) {
    console.error('confess admin list failed', err);
    return json({ error: '목록을 불러오지 못했어요' }, 500, NO_INDEX);
  }
}

export async function onRequestPost({ request, env }) {
  if (!sameOrigin(request)) return json({ error: 'forbidden' }, 403, NO_INDEX);
  if (!(await isAdmin(request, env.ADMIN_KEY))) return denied();
  let payload;
  try {
    payload = await request.json();
  } catch {
    return json({ error: '잘못된 요청이에요' }, 400, NO_INDEX);
  }
  const id = Number(payload?.id);
  const sql = ACTIONS[payload?.action];
  if (!Number.isInteger(id) || id <= 0 || !sql) return json({ error: '잘못된 요청이에요' }, 400, NO_INDEX);
  try {
    const row = await env.DB.prepare(sql).bind(id).first();
    if (!row) return json({ error: '숨김 상태인 글이 아니에요(이미 처리됐을 수 있어요)' }, 409, NO_INDEX);
    console.log(`confess admin ${payload.action} #${id}`);
    return json({ id: row.id, hidden: row.hidden }, 200, NO_INDEX);
  } catch (err) {
    console.error('confess admin action failed', err);
    return json({ error: '처리하지 못했어요' }, 500, NO_INDEX);
  }
}
