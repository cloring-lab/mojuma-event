// POST /api/confess/report  {"id": 12}  → 신고 +1 (기기당 한 번), 3회 쌓이면 숨김
// 표가 반영될 때마다 #monitoring에 알림(10/18). 숨긴 글은 /admin에서 되살리거나 삭제한다(11/19)
import { vote } from '../../_lib/vote.js';
import { HIDE_AT_REPORTS } from '../../_lib/confess.js';
import { sendReportAlert } from '../../_lib/alert.js';

export const onRequestPost = ({ request, env, waitUntil }) =>
  vote(request, env, 'report',
    `reports = reports + 1, hidden = CASE WHEN hidden = 0 AND reports + 1 >= ${HIDE_AT_REPORTS} THEN 1 ELSE hidden END`,
    null,
    (row, site) => waitUntil(sendReportAlert(env, row, site)));
