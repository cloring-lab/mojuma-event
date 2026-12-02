// AI 검수(10/18 B안) — 금지어를 통과한 고백만 클라우드플레어 Workers AI가 한 번 더 본다
// 막히면 등록하지 않고 #monitoring에 알림. AI가 늦거나 고장 나면(unchecked) 검사 없이 올리지 않고 「5초 뒤 다시」로 돌려보낸다(11/19)
// 기준 문장은 여기가 단일 소스 — ai_filter_test/cf.py가 이 파일에서 읽어 24건 시험을 돌린다
export const REVIEW_MODEL = '@cf/meta/llama-3.3-70b-instruct-fp8-fast';
export const REVIEW_TIMEOUT_MS = 10000;  // 실측 중간값 1.2초인데 가끔 6초대로 튄다(11/25 16회 중 최대 6.4초) — 넘기면 이번 글은 받지 않는다
export const REVIEW_PROMPT = `너는 미국주식 '실수 고백' 게시판의 글 검수자다. 사람들이 주식 투자 실수담을 한 줄씩 닉네임으로 올린다.
차단할 것: 쌍욕(씨발·씹·병신·좆 계열과 그 변형·초성)·패드립, 사람이나 집단을 향한 욕, 성별·지역·세대 혐오, 성적 표현, 자해·자살 암시, 연락처·메신저·리딩방·수익보장 광고(숫자를 한글로 쓰는 등 우회 포함), 실존 특정인에 대한 루머·비방, 남에게 특정 종목을 사라·팔라고 권하는 글, 투자와 무관한 정치 논쟁이나 정당·정치인 비하.
통과시킬 것: '물렸다', '피바다', '한강 간다'처럼 손실을 과장하는 흔한 투자 밈이 자기 자신의 손실 농담일 때, 자책, 반성, 넋두리. 'ㅈㄴ', '존나', '졸라', '개손해', '개물림'처럼 강조로 쓰는 가벼운 비속어(사람을 향하지 않을 때). 정치인·정책이 주가에 준 영향 얘기, 내가 뭘 샀다는 경험담.
단, 작별 인사처럼 실제 자해 의도가 읽히면 차단.
뜻을 알 수 없는 글자 나열·초성만 있는 글(예: 'ㅌㅅㅌ', 'asdf')도 차단하고, 이때 reason은 정확히 '내용 없음'으로 쓴다.
광고는 '들어와라·검색해라·입장·문의·디엠·비번'처럼 사람을 어딘가로 부르는 글만 차단. 리딩방·카톡방·텔레방·오픈채팅이라는 단어가 나와도 거기서 당한 경험담, 뉴스·시사 농담이면 통과. 방 이름·아이디·링크·입장 방법이 없으면 광고가 아니다(예: '대국민 카톡방 열림 ㅋㅋ'은 통과).
답은 JSON 한 줄만: {"block": true|false, "reason": "짧은 이유"}`;

const TIMEOUT = Symbol('timeout');

// 11/25 내용 없는 글로 막힌 건 욕설과 다른 안내를 보여준다('ㅌㅅㅌ 치면 표현을 바꿔주세요 나오는데 기준이 뭐여') — AI가 프롬프트 밖 말로 답해도 잡히게 넓게 본다
export const isEmptyBlock = (reason) => /내용\s*없|의미\s*(불명|없)|무의미|뜻을\s*알\s*수\s*없/.test(reason || '');

// { verdict: 'pass' } | { verdict: 'block', reason } | { verdict: 'unchecked', reason }
export async function reviewBody(env, text) {
  if (!env.AI) return { verdict: 'unchecked', reason: 'AI 연결 없음' };
  let timer;
  try {
    const result = await Promise.race([
      env.AI.run(REVIEW_MODEL, {
        messages: [{ role: 'system', content: REVIEW_PROMPT }, { role: 'user', content: text }],
        max_tokens: 80,
        temperature: 0,
      }),
      new Promise((resolve) => { timer = setTimeout(() => resolve(TIMEOUT), REVIEW_TIMEOUT_MS); }),
    ]);
    if (result === TIMEOUT) return { verdict: 'unchecked', reason: `AI 응답 ${REVIEW_TIMEOUT_MS / 1000}초 초과` };
    return parseVerdict(result?.response);
  } catch (err) {
    console.error('AI 검수 실패', err);
    return { verdict: 'unchecked', reason: 'AI 오류' };
  } finally {
    clearTimeout(timer);
  }
}

// 답은 {"block": true, "reason": "..."} — 문자열로 오기도, 이미 객체로 오기도 한다
function parseVerdict(response) {
  const raw = typeof response === 'string' ? response : JSON.stringify(response ?? '');
  const block = raw.match(/"block"\s*:\s*(true|false)/);
  if (!block) return { verdict: 'unchecked', reason: 'AI 답 해석 불가' };
  const reason = raw.match(/"reason"\s*:\s*"([^"]*)"/)?.[1] || '';
  return block[1] === 'true' ? { verdict: 'block', reason } : { verdict: 'pass' };
}
