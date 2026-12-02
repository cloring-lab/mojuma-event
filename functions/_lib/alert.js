// #monitoring 알림 — 신고가 한 표 들어올 때마다 #monitoring에 글 내용·신고 수·숨김 여부를 남긴다(10/18)
// 슬랙이 실패해도 신고 자체는 이미 반영됐으니 응답을 막지 않는다(waitUntil로 뒤에서 보냄)
import { HIDE_AT_REPORTS } from './confess.js';

const MONITORING_CHANNEL = 'C0BQKPTKE12'; // 신고 알림 받는 슬랙 채널(김정민 개인 슬랙 채널) — 운영자가 바뀌면 다른 채널로 교체
const SITE_LABEL = { prod: '운영', preview: '프리뷰' };
// 슬랙 제어 문자 — 고백에 <!channel> 같은 게 들어와도 전체 호출·링크로 바뀌지 않게
const escapeSlack = (text) => String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// 숨긴 글을 되살리거나 지우는 곳(11/19) — 옛 moderate.py 대신
const ADMIN_URL = { prod: 'https://mojuma.globalmoneyclub.co.kr/admin', preview: '프리뷰 주소/admin' };

export function reportMessage(post, site) {
  const state = post.hidden
    ? `🙈 *숨김 처리됨* — 되살리거나 지우려면 ${ADMIN_URL[site] || ADMIN_URL.prod}`
    : `아직 노출 중(${HIDE_AT_REPORTS}번이면 자동 숨김)`;
  return [
    `*🚩 회피자의 고백 신고* (${SITE_LABEL[site] || site}) · 글 #${post.id} · 신고 ${post.reports}/${HIDE_AT_REPORTS}`,
    `> ${escapeSlack(post.body)}`,
    state,
  ].join('\n');
}

// AI 검수 알림 — block: 막힌 글(등록 안 됨)의 본문·이유 / down: AI가 답을 못 해 글을 받지 않는 중(10분에 한 번만)
export function reviewMessage(kind, text, reason, site) {
  const where = SITE_LABEL[site] || site;
  if (kind === 'down') {
    return `*⚠️ 회피자의 고백 AI 검사 고장* (${where}) · ${escapeSlack(reason || '-')} — 고칠 때까지 고백이 안 올라가요(이용자에겐 5초 뒤 다시 안내). 10분 안에 또 나면 이 알림은 생략`;
  }
  return [`*🤖 회피자의 고백 AI 차단* (${where}) · 등록 안 됨 · 이유: ${escapeSlack(reason || '-')}`, `> ${escapeSlack(text)}`].join('\n');
}

export const sendReportAlert = (env, post, site) => postToMonitoring(env, reportMessage(post, site), `report ${post.id}`);

export async function postToMonitoring(env, text, label) {
  if (!env.SLACK_BOT_TOKEN) {
    console.warn('SLACK_BOT_TOKEN 없음 — 알림을 보내지 않았어요', label);
    return;
  }
  try {
    const res = await fetch('https://slack.com/api/chat.postMessage', {
      method: 'POST',
      headers: { 'content-type': 'application/json; charset=utf-8', authorization: `Bearer ${env.SLACK_BOT_TOKEN}` },
      body: JSON.stringify({ channel: MONITORING_CHANNEL, text, unfurl_links: false }),
    });
    const data = await res.json();
    if (!data.ok) console.error('알림 실패', label, data.error);
  } catch (err) {
    console.error('알림 실패', label, err);
  }
}
