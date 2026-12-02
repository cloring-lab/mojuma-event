// 「나도 그랬어」·신고 공용 — 한 기기(gmc_dev 쿠키)가 같은 글에 한 번씩만
import { readCookie, DEV_COOKIE, siteOf, json, sameOrigin, authorOf } from './confess.js';

// 10/23 시험: 쿠키만 바꾸면 한 사람이 신고 3번으로 남의 글을 숨기고 공감도 마음대로 올렸다.
// 기기(쿠키) 중복 방지는 그대로 두고, 같은 IP(HMAC)에서 들어오는 표 수에 상한을 하나 더 건다.
// 신고는 IP당 1표 → 숨김에 서로 다른 IP 3곳이 필요. 공감은 같은 와이파이·통신사 공용 IP 일행을 감안해 3표
const VOTES_PER_IP = { report: 1, amen: 3 };

// 요청을 읽어 { voter, id } 또는 거절 응답({ error })을 돌려준다
async function readVote(request, env) {
  if (!sameOrigin(request)) return { error: json({ error: 'forbidden' }, 403) };
  const voter = readCookie(request, DEV_COOKIE);
  if (!voter) return { error: json({ error: '새로고침 후 다시 눌러주세요' }, 400) };
  let payload;
  try {
    payload = await request.json();
  } catch {
    return { error: json({ error: '잘못된 요청이에요' }, 400) };
  }
  const id = Number(payload?.id);
  if (!Number.isInteger(id) || id <= 0) return { error: json({ error: '잘못된 요청이에요' }, 400) };
  const site = siteOf(new URL(request.url));
  const post = await env.DB.prepare('SELECT id FROM confess_posts WHERE id = ?1 AND site = ?2 AND hidden = 0').bind(id, site).first();
  if (!post) return { error: json({ error: '없는 고백이에요' }, 404) };
  return { voter, id, undo: payload?.on === false };
}

// applySet: 표가 새로 들어갔을 때 고칠 열 / undoSet: 표를 거둬들였을 때(없으면 거두기 불가 — 신고)
// onCounted(row, site): 새 표가 실제로 반영됐을 때 한 번 — 신고 알림용
// 표 기록과 숫자 올리기를 한 트랜잭션(batch)으로 묶는다(11/19). 둘째 문장은 첫 문장이 실제로 한 줄을 바꿨을 때만(changes() = 1)
// 돌아서, 중간에 끊겨도 표와 숫자가 어긋나지 않는다
export async function vote(request, env, kind, applySet, undoSet = null, onCounted = null) {
  try {
    const { error, voter, id, undo } = await readVote(request, env);
    if (error) return error;
    const takeBack = Boolean(undo && undoSet);
    const record = takeBack
      ? env.DB.prepare('DELETE FROM confess_votes WHERE post_id = ?1 AND voter = ?2 AND kind = ?3').bind(id, voter, kind)
      : env.DB.prepare(
        `INSERT OR IGNORE INTO confess_votes (post_id, voter, kind, ip) SELECT ?1, ?2, ?3, ?4
         WHERE (SELECT COUNT(*) FROM confess_votes WHERE post_id = ?1 AND kind = ?3 AND ip = ?4) < ?5`,
      ).bind(id, voter, kind, await authorOf(request, env.HASH_SECRET), VOTES_PER_IP[kind] ?? 1);
    const [recorded, , current] = await env.DB.batch([
      record,
      env.DB.prepare(`UPDATE confess_posts SET ${takeBack ? undoSet : applySet} WHERE id = ?1 AND changes() = 1`).bind(id),
      env.DB.prepare(
        `SELECT id, body, amen, hidden, reports,
                EXISTS (SELECT 1 FROM confess_votes WHERE post_id = ?1 AND voter = ?2 AND kind = ?3) AS mine
         FROM confess_posts WHERE id = ?1`,
      ).bind(id, voter, kind),
    ]);
    const counted = Boolean(recorded.meta.changes);
    const row = current.results[0];
    if (counted && !takeBack && onCounted) onCounted(row, siteOf(new URL(request.url)));
    // on = 이 기기의 표가 지금 남아 있는지 — IP 상한에 걸려 안 세졌으면 false라서 화면이 눌림 표시를 되돌린다
    return json({ amen: row.amen, hidden: row.hidden !== 0, counted, on: Boolean(row.mine) });
  } catch (err) {
    console.error(`confess ${kind} failed`, err);
    return json({ error: '잠시 후 다시 눌러주세요' }, 500);
  }
}
