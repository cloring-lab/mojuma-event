// 「회피자의 고백」 글 거르기 1단계 — 금지어. 통과한 글은 ai_review.js가 한 번 더 본다(10/14 「금칙어+신고」, 10/18 AI 추가)
// 실수담 놀이라 「망했다」「물렸다」 같은 시장 밈은 그대로 둔다. 막는 건 욕설·비하, 성적 표현, 자해, 연락처·링크·리딩방 광고뿐
export const MIN_LEN = 2;
export const MAX_LEN = 80;

const BANNED = [
  // 욕설·비하
  '시발', '씨발', '씨빨', '시빨', 'ㅅㅂ', 'ㅆㅂ', 'ㅅ ㅂ', '병신', 'ㅂㅅ', '븅신', '좆', 'ㅈ같', '개새끼', '개새기',
  '니미럴', '느금', '엠창', '창녀', '틀딱', '김치녀',
  // 초성·영어 변형(10/18 — AI가 'ㅄ같은', 'sibal'을 놓쳐서). '시바'는 시바이누(코인)가 걸려서 뺌
  'ㅄ', '씨바', 'ㅗ', 'sibal', 'fuck', 'shit',
  // 성적 표현
  '섹스', '야동',
  // 자해 — 「판 다음날 올라서 죽고싶다ㅋㅋ」 같은 밈은 살리려고 '죽고싶'은 뺌, 진짜 자해 암시는 AI 검수가 본다(10/18)
  '자살', '자해', '뛰어내리',
  // 광고 단어(리딩방·카톡방·텔레방·오픈채팅·수익보장·무료추천·급등주추천)는 경험담·시사 농담에도 쓰여서 전부 뺌
  // — 초대·영업 글인지는 AI 검수가 본다(10/18). 링크·연락처·@아이디는 아래 정규식이 그대로 막는다
];
const LINKISH = /(https?:\/\/|www\.|\.com\b|\.kr\b|\.net\b|\.io\b|open\.kakao|t\.me\/|@[a-z0-9_.]{3,})/i;
const PHONE = /(01[016789][\s.-]?\d{3,4}[\s.-]?\d{4})/;

// 기호를 끼워 넣은 우회(시.발, 병*신)는 기호만 지우고 본다. 띄어쓰기까지 지우면 「시 발표」→「시발표」처럼
// 멀쩡한 문장이 걸려서, 띄어쓰기를 지운 비교는 세 글자 이상 금칙어에만 쓴다(빠진 건 신고 3회로 숨긴다)
const strip = (text) => text.toLowerCase().replace(/[^0-9a-z가-힣ㄱ-ㅎㅏ-ㅣ\s]/g, '');
const squash = (text) => strip(text).replace(/\s/g, '');
const hit = (text) => {
  const stripped = strip(text);
  const flat = squash(text);
  return BANNED.some((w) => stripped.includes(w) || (w.replace(/\s/g, '').length >= 3 && flat.includes(squash(w))));
};

// 통과하면 { ok: true, text }, 아니면 { ok: false, reason } — reason은 화면에 그대로 보여준다
const INVISIBLE = /[\u00ad\u180e\u200b-\u200f\u202a-\u202e\u2060-\u2064\u2066-\u206f\ufeff]/g;

export const MAX_LINES = 5;

// 줄바꿈은 쓴 그대로 살린다(12/3). 빈 줄은 한 줄로 줄이고,
// 피드 쪽지가 세로로 길어지지 않게 MAX_LINES 줄을 넘는 줄바꿈은 띄어쓰기로 붙인다
const tidyLines = (text) => {
  const lines = text.split(/\r\n?|\n/).map((l) => l.replace(/\s+/g, ' ').trim()).filter(Boolean);
  return [...lines.slice(0, MAX_LINES - 1), lines.slice(MAX_LINES - 1).join(' ')].filter(Boolean).join('\n');
};

export function checkBody(raw) {
  if (typeof raw !== 'string') return { ok: false, reason: '고백을 적어주세요' };
  // 보이지 않는 문자(제로폭·방향 제어·BOM)는 먼저 지운다 — 「씨​발」처럼 끼워 금칙어를 피하던 것(10/23 시험)
  const text = tidyLines(raw.replace(INVISIBLE, ''));
  if (text.length < MIN_LEN) return { ok: false, reason: '조금만 더 털어놔 주세요' };
  if (text.length > MAX_LEN) return { ok: false, reason: `${MAX_LEN}자까지만 고백할 수 있어요` };
  if (LINKISH.test(text) || PHONE.test(text)) return { ok: false, reason: '링크나 연락처는 남길 수 없어요' };
  if (hit(text)) {
    return { ok: false, reason: '이 고백은 올릴 수 없어요. 표현을 바꿔주세요' };
  }
  // ㅋㅋㅋ·ㅠㅠㅠ는 흔한 말투라 몇 번을 써도 둔다(10/18). 글 전체가 한 글자 반복뿐일 때만 막는다
  if (/^(.)\1+$/.test(squash(text))) return { ok: false, reason: '고백 내용을 적어주세요' };
  return { ok: true, text };
}

// 닉네임(11/24) — 직접 입력은 없앴다(「이상한 글 쓰는 애들 막고 싶다」). 닉네임은 AI 검수를 안 거쳐서
// 욕·광고·전화번호가 그대로 피드에 뜰 수 있었다. 이제 「매매 습관 + 음식 이름」 조합(16×16=256개)만 받는다.
// 화면(screen/confess/confess.js)의 NICK_ADJ·FOODS 이름과 같아야 한다
export const NICK_ADJ = ['물타는', '존버하는', '풀매수한', '몰빵한', '손절못한', '꽉물린', '저점놓친', '단타치는',
  '추매하는', '익절한', '분할매수', '적립식', '고점에산', '숏신사', '롱쟁이', '대풀롱'];
export const NICK_FOODS = ['연어회', '광어회', '참치회', '방어회', '도미회', '우럭회', '단새우회', '문어회',
  '페퍼로니피자', '불고기피자', '새우피자', '포테이토피자', '하와이안피자', '고르곤졸라피자', '콤비네이션피자', '마르게리타피자'];
const NICK_ALLOWED = new Set(NICK_ADJ.flatMap((a) => NICK_FOODS.map((f) => a + f)));

// 닉네임 없이 들어온 글(옛 화면 캐시)도 조합 닉네임을 붙인다 — 같은 씨앗(기기 쿠키)이면 늘 같은 이름
export function nickFromSeed(seed) {
  let h = 0;
  for (const ch of String(seed)) h = (h * 31 + ch.codePointAt(0)) >>> 0;
  return NICK_ADJ[Math.floor(h / NICK_FOODS.length) % NICK_ADJ.length] + NICK_FOODS[h % NICK_FOODS.length];
}

export function checkNick(raw) {
  if (typeof raw !== 'string' || !NICK_ALLOWED.has(raw.trim())) return { ok: false, reason: '닉네임은 새로고침 버튼으로만 정할 수 있어요' };
  return { ok: true, nick: raw.trim() };
}
