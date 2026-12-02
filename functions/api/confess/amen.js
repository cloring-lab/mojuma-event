// POST /api/confess/amen  {"id": 12}  → 「나도 그랬어」 +1 (기기당 한 번)
//                         {"id": 12, "on": false} → 다시 눌러 취소 -1 (10/15)
import { vote } from '../../_lib/vote.js';

export const onRequestPost = ({ request, env }) =>
  vote(request, env, 'amen', 'amen = amen + 1', 'amen = MAX(amen - 1, 0)');
