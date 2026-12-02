// GET  /api/confess?sort=live|top[&since=<id>]  → 고백 목록(실시간=최신순 40개 / 공범순=전체 누적 「나도 그랬어」 많은 순 30개 — 10/15)
//                                                + total = 숨김 뺀 전체 고백 개수(「실시간 고백」 옆 숫자, 10/16)
// POST /api/confess  {"body": "...", "nick"?: "..."} → 고백 올리기(닉네임은 직접 입력·랜덤 생성, 11/24). 금칙어 → AI 검수 → 바로 올라간다(신고 3회면 숨김)
//                                                   AI가 답을 못 하면 503 + retryAfter(초) — 화면이 그만큼 기다렸다 다시 올리게 한다
// 화면은 15초마다 since=<마지막 id>로 새 글만 받아간다 — 한 번에 몇 줄만 읽는다
import { checkBody, checkNick, nickFromSeed } from '../../_lib/moderation.js';
import { reviewBody, isEmptyBlock } from '../../_lib/ai_review.js';
import { postToMonitoring, reviewMessage } from '../../_lib/alert.js';
import {
  DEV_COOKIE, POST_GAP_SEC, POSTS_PER_DAY, LIVE_LIMIT, TOP_LIMIT, AI_CALL_GAP_SEC, AI_CALLS_PER_HOUR, PII_KEEP_SEC,
  siteOf, kstDay, nowSec, json, sameOrigin, newDeviceId, deviceCookie, authorOf, toPost, readCookie, POST_COLUMNS, ownerOf, MINE_LIMIT,
} from '../../_lib/confess.js';

const LIST_CACHE_SEC = 5;   // 같은 목록을 여러 명이 동시에 열어도 D1은 5초에 한 번만 읽는다

// 기기 쿠키(「나도 그랬어」 한 번만 세기 + 자동 닉네임의 씨앗) — 없으면 이번 응답에서 새로 붙인다
function deviceOf(request) {
  const existing = readCookie(request, DEV_COOKIE);
  return existing ? { id: existing, isNew: false } : { id: newDeviceId(), isNew: true };
}

function withDevice(device, res) {
  if (device.isNew) res.headers.append('set-cookie', deviceCookie(device.id));
  return res;
}

async function loadList(env, site, sort) {
  if (sort === 'top') {
    const { results } = await env.DB
      .prepare(`SELECT ${POST_COLUMNS} FROM confess_posts WHERE site = ?1 AND hidden = 0 ORDER BY amen DESC, id DESC LIMIT ?2`)
      .bind(site, TOP_LIMIT).all();
    return results.map(toPost);
  }
  const { results } = await env.DB
    .prepare(`SELECT ${POST_COLUMNS} FROM confess_posts WHERE site = ?1 AND hidden = 0 ORDER BY id DESC LIMIT ?2`)
    .bind(site, LIVE_LIMIT).all();
  return results.map(toPost);
}

// 개수는 목록 스냅샷(5초 캐시)에만 싣는다. 15초 폴링마다 세면 글이 쌓일수록 읽는 줄이 방문자 수만큼 곱해진다 — 폴링 사이엔 화면이 새 글 수만큼 더한다
async function countAll(env, site) {
  const row = await env.DB
    .prepare('SELECT COUNT(*) AS n FROM confess_posts WHERE site = ?1 AND hidden = 0')
    .bind(site).first();
  return Number(row?.n || 0);
}

async function cachedSnapshot(env, site, sort) {
  const key = new Request(`https://confess.cache/${site}/${sort}`);
  const cache = caches.default;
  const hit = await cache.match(key);
  if (hit) return hit.json();
  const [posts, total] = await Promise.all([loadList(env, site, sort), countAll(env, site)]);
  const snap = { posts, total };
  await cache.put(key, new Response(JSON.stringify(snap), { headers: { 'cache-control': `max-age=${LIST_CACHE_SEC}` } }));
  return snap;
}

export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const site = siteOf(url);
  const sort = url.searchParams.get('sort') === 'top' ? 'top' : 'live';
  const since = Number(url.searchParams.get('since'));
  try {
    const device = deviceOf(request);
    const me = {};
    if (Number.isInteger(since) && since > 0) {
      const { results } = await env.DB
        .prepare(`SELECT ${POST_COLUMNS} FROM confess_posts WHERE site = ?1 AND hidden = 0 AND id > ?2 ORDER BY id LIMIT 20`)
        .bind(site, since).all();
      return withDevice(device, json({ posts: results.map(toPost), me }));
    }
    const snap = await cachedSnapshot(env, site, sort);
    const owner = device.isNew ? null : await ownerOf(env.HASH_SECRET, device.id);
    if (owner) {
      const { results } = await env.DB
        .prepare('SELECT id FROM confess_posts WHERE site = ?1 AND owner = ?2 AND hidden = 0 ORDER BY id DESC LIMIT ?3')
        .bind(site, owner, MINE_LIMIT).all();
      me.mine = results.map((r) => r.id);
    }
    return withDevice(device, json({ ...snap, sort, me }));
  } catch (err) {
    console.error('confess list failed', err);
    return json({ error: '고백을 불러오지 못했어요' }, 500);
  }
}

const AI_RETRY_SEC = AI_CALL_GAP_SEC;
const AI_DOWN_ALERT_SEC = 600;   // AI 고장 알림은 10분에 한 번만 — 고장 난 동안 글마다 울리지 않게

// AI를 부를 자리를 하나 잡는다. 확인과 기록을 한 문장으로 해서 동시 요청이 끼어들지 못한다.
// 자리가 없으면 { error, retryAfter }, 있으면 null
async function takeAiSlot(env, author, now) {
  const taken = await env.DB
    .prepare(`INSERT INTO confess_ai_calls (author, created_at)
              SELECT ?1, ?2
              WHERE NOT EXISTS (SELECT 1 FROM confess_ai_calls WHERE author = ?1 AND created_at > ?2 - ?3)
                AND (SELECT COUNT(*) FROM confess_ai_calls WHERE author = ?1 AND created_at > ?2 - 3600) < ?4`)
    .bind(author, now, AI_CALL_GAP_SEC, AI_CALLS_PER_HOUR).run();
  if (taken.meta.changes) return null;
  const last = await env.DB
    .prepare('SELECT MAX(created_at) AS at, COUNT(*) AS n FROM confess_ai_calls WHERE author = ?1 AND created_at > ?2 - 3600')
    .bind(author, now).first();
  if (Number(last?.n || 0) >= AI_CALLS_PER_HOUR) return { error: '고백을 너무 자주 시도했어요. 잠시 후 다시 해주세요', retryAfter: 3600 };
  const wait = Math.max(1, AI_CALL_GAP_SEC - (now - Number(last?.at || now)));
  return { error: `${wait}초 뒤 다시 올려주세요`, retryAfter: wait };
}

async function alertAiDown(env, reason, site) {
  const key = new Request(`https://confess.cache/ai-down/${site}`);
  if (await caches.default.match(key)) return;
  await caches.default.put(key, new Response('1', { headers: { 'cache-control': `max-age=${AI_DOWN_ALERT_SEC}` } }));
  await postToMonitoring(env, reviewMessage('down', '', reason, site), 'ai down');
}

// 보관 기한 지난 흔적 지우기 — 글이 올라갈 때 뒤에서 한 번씩. 지울 게 없으면 바꾸는 줄도 없다
// AI 호출 기록은 하루, 글·표의 IP 해시는 PII_KEEP_SEC 뒤에 비운다(글과 공감 수는 그대로)
async function forgetOldTraces(env, now) {
  const cutoff = now - PII_KEEP_SEC;
  try {
    await env.DB.batch([
      env.DB.prepare('DELETE FROM confess_ai_calls WHERE created_at < ?1').bind(now - 86400),
      env.DB.prepare("UPDATE confess_posts SET author = '' WHERE created_at < ?1 AND author != ''").bind(cutoff),
      env.DB.prepare(`UPDATE confess_votes SET ip = NULL WHERE ip IS NOT NULL
                      AND post_id IN (SELECT id FROM confess_posts WHERE created_at < ?1)`).bind(cutoff),
    ]);
  } catch (err) {
    console.error('오래된 흔적 지우기 실패', err);
  }
}

export async function onRequestPost({ request, env, waitUntil }) {
  if (!sameOrigin(request)) return json({ error: 'forbidden' }, 403);
  let payload;
  try {
    payload = await request.json();
  } catch {
    return json({ error: '잘못된 요청이에요' }, 400);
  }
  const checked = checkBody(payload?.body);
  if (!checked.ok) return json({ error: checked.reason }, 422);
  // 닉네임을 안 보내면(옛 화면 캐시) 기기 쿠키로 조합 닉네임을 정해 붙인다
  const nickChecked = payload?.nick == null ? null : checkNick(payload.nick);
  if (nickChecked && !nickChecked.ok) return json({ error: nickChecked.reason, field: 'nick' }, 422);

  const url = new URL(request.url);
  const site = siteOf(url);
  const now = nowSec();
  try {
    const author = await authorOf(request, env.HASH_SECRET);
    const recent = await env.DB
      .prepare('SELECT SUM(created_at > ?2) AS burst, COUNT(*) AS daily FROM confess_posts WHERE author = ?1 AND created_at > ?3')
      .bind(author, now - POST_GAP_SEC, now - 86400).first();
    if (Number(recent?.burst || 0) > 0) return json({ error: '조금 있다가 다시 고백해 주세요' }, 429);
    if (Number(recent?.daily || 0) >= POSTS_PER_DAY) return json({ error: '오늘은 고백을 너무 많이 했어요' }, 429);

    // AI 검수(10/18) — 도배 제한 뒤에 불러서 AI 호출 수를 아낀다.
    // 막힌 글은 confess_posts에 안 남아 위 제한에 안 걸리니, AI를 부를 때마다 따로 적고 그걸로 센다(11/19)
    const slot = await takeAiSlot(env, author, now);
    if (slot) return json({ error: slot.error, retryAfter: slot.retryAfter }, 429);
    const review = await reviewBody(env, checked.text);
    if (review.verdict === 'block') {
      waitUntil(postToMonitoring(env, reviewMessage('block', checked.text, review.reason, site), 'ai block'));
      return json({ error: isEmptyBlock(review.reason) ? '고백 내용을 적어주세요' : '이 고백은 올릴 수 없어요. 표현을 바꿔주세요' }, 422);
    }
    if (review.verdict === 'unchecked') {
      waitUntil(alertAiDown(env, review.reason, site));
      return json({ error: `검사가 잠깐 밀렸어요. ${AI_RETRY_SEC}초 뒤 다시 올려주세요`, retryAfter: AI_RETRY_SEC }, 503);
    }

    const device = deviceOf(request);
    const nick = nickChecked ? nickChecked.nick : nickFromSeed(device.id);
    // 저장도 「20초 안에 쓴 글이 없을 때만」 조건을 건 한 문장 — 위 확인과 AI 검수(~1초) 사이에 동시 요청이 끼어들어
    // 2건이 들어가던 틈(10/23 시험)을 막는다. 조건에 걸리면 RETURNING이 비어 row가 null
    const row = await env.DB
      .prepare(`INSERT INTO confess_posts (site, day, created_at, body, author, nick, owner)
                SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?8
                WHERE NOT EXISTS (SELECT 1 FROM confess_posts WHERE author = ?5 AND created_at > ?3 - ?7)
                RETURNING ${POST_COLUMNS}`)
      .bind(site, kstDay(now * 1000), now, checked.text, author, nick, POST_GAP_SEC, await ownerOf(env.HASH_SECRET, device.id)).first();
    if (!row) return json({ error: '조금 있다가 다시 고백해 주세요' }, 429);
    waitUntil(forgetOldTraces(env, now));
    return withDevice(device, json({ post: { ...toPost(row), mine: true } }, 201));
  } catch (err) {
    console.error('confess insert failed', err);
    return json({ error: '고백을 올리지 못했어요. 잠시 후 다시 해주세요' }, 500);
  }
}
