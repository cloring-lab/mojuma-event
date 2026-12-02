// 「회피자의 고백」 API 공용 — 운영/프리뷰 구분, 기기 쿠키, 도배 제한용 IP 해시
export const PROD_HOSTS = new Set(['gmc-mojuma.pages.dev', 'mojuma.globalmoneyclub.co.kr', 'event.gmc-mojuma.pages.dev']);
export const DEV_COOKIE = 'gmc_dev';
export const HIDE_AT_REPORTS = 3;          // 신고 3회면 자동으로 숨김(10/14)
export const POST_GAP_SEC = 20;            // 한 사람이 연달아 쓰는 간격
export const POSTS_PER_DAY = 30;           // 한 사람 하루 최대
export const AI_CALL_GAP_SEC = 5;          // AI 검사는 한 사람이 5초에 한 번 — AI가 밀렸을 때 「5초 뒤 다시」와 같은 값(11/19)
export const AI_CALLS_PER_HOUR = 10;       // 막힌 글도 AI를 부른다 — 시간당 상한으로 비용·알림을 묶는다
export const PII_KEEP_SEC = 60 * 60 * 24 * 90;   // IP 해시(author·표 ip)는 90일 뒤 지운다 — 통신비밀보호법 접속기록 3개월 관행(11/19)
export const LIVE_LIMIT = 40;
export const TOP_LIMIT = 30;
const KST_OFFSET_MS = 9 * 60 * 60 * 1000;
const YEAR_SEC = 60 * 60 * 24 * 365;

export const siteOf = (url) => (PROD_HOSTS.has(url.host) ? 'prod' : 'preview');
export const kstDay = (ms = Date.now()) => new Date(ms + KST_OFFSET_MS).toISOString().slice(0, 10);
export const nowSec = () => Math.floor(Date.now() / 1000);

export const json = (body, status = 200, headers = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers },
  });

// 같은 주소에서 온 요청만 받는다(다른 사이트가 대신 글을 올리는 것 방지)
export function sameOrigin(request) {
  const origin = request.headers.get('origin');
  if (!origin) return true;
  try {
    return new URL(origin).host === new URL(request.url).host;
  } catch {
    return false;
  }
}

const b64url = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

export function newDeviceId() {
  return b64url(crypto.getRandomValues(new Uint8Array(16)));
}

export const deviceCookie = (id) => `${DEV_COOKIE}=${id}; Path=/; Max-Age=${YEAR_SEC}; Secure; HttpOnly; SameSite=Lax`;

export function readCookie(request, name) {
  const raw = request.headers.get('cookie') || '';
  for (const part of raw.split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === name) return decodeURIComponent(v.join('='));
  }
  return null;
}

// 비밀값이 빠진 채 돌면 모든 사람의 IP 해시·글 주인 표식이 공개된 값으로 계산된다 — 조용히 넘어가지 말고 요청을 실패시킨다(11/19)
export function requireSecret(secret) {
  if (!secret) throw new Error('HASH_SECRET이 설정되지 않았어요');
  return secret;
}

// 원래 IP는 저장하지 않는다 — 비밀값으로 HMAC한 앞 16자만 남겨 도배 제한에만 쓴다
export async function authorOf(request, secret) {
  const ip = request.headers.get('cf-connecting-ip') || 'local';
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(requireSecret(secret)), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`author:${ip}`)));
  return b64url(sig).slice(0, 16);
}

// 내 글 지우기(11/25) — 글에 기기 쿠키를 비밀값으로 HMAC한 표식(owner)을 남겨, 같은 기기에서만 지울 수 있게 한다
// 기기 쿠키 원값은 저장하지 않는다. 쿠키가 없으면 표식도 없다(null) — 표식 없는 옛 글은 아무도 못 지운다
export async function ownerOf(secret, deviceId) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(requireSecret(secret)), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  if (!deviceId) return null;
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`owner:${deviceId}`)));
  return b64url(sig).slice(0, 16);
}
export const MINE_LIMIT = 50;

export const toPost = (r) => ({ id: r.id, body: r.body, amen: r.amen, at: r.created_at, nick: r.nick || null });
export const POST_COLUMNS = 'id, body, amen, created_at, nick';
