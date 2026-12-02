// 「회피자의 고백」 응모 카드 — 고백이 올라가면(cf:posted) 쪽지 칸 자리에 회·피자 추첨 응모 카드를 띄운다
// 10/17 응모 칸은 구글폼 iframe으로 바꿨다(1안). 번호는 브라우저에서 구글폼으로 바로 가고,
// 이 페이지 코드는 다른 출처의 iframe 안 입력값을 읽을 수 없다 — 우리 쪽엔 번호가 남지 않는다.
// 10/17 회사 계정 폼(, 편집 1lXg4tcK…)으로 교체. 방금 쓴 고백은 폼 '내가 남긴 고백' 칸에 미리 채워 다시 안 쓰게 한다(entry.<번호> = 문항 ID 16진수 → 10진수)
// 10/23 로딩 개선('텅 빈 흰 화면'): ① 고백 칸을 처음 누르면 숨은 iframe으로 폼을 미리 한 번 불러 구글 리소스를 캐시에 올려 둔다
// ② 진짜 폼이 뜨기 전엔 흰 판 대신 '응모 창 여는 중' 안내 ③ 8초 넘으면 새 창 링크
(() => {
  'use strict';
  const FORM_URL = 'https://docs.google.com/forms/d/e/1FAIpQLSfn2Ceygzt0_3AKNW9esAxeqtvq43FYS-FkQZCGSerDpv5IBw/viewform?embedded=true';
  const PREFILL_BODY = 'entry.422719805';   // '내가 남긴 고백' 문항
  const PREFILL_ID = 'entry.1681618094';    // '닉네임' 문항(11/25) — 'No.60 저점놓친고르곤졸라피자'. 닉네임은 겹쳐서 앞의 글 번호로 당첨 글을 찾는다
  const SLOW_MS = 8000;
  const $ = (id) => document.getElementById(id);
  const root = $('confess');
  const card = $('cfEntry');
  const frame = $('cfGform');
  if (!root || !card || !frame) return;
  const box = frame.parentElement;
  const compose = $('cfForm');
  const input = $('cfInput');
  const skip = $('cfSkip');
  const kakao = $('cfKakao');
  const alt = $('cfGfAlt');
  const fin = $('cfFin');
  let loads = 0;
  let entered = false;   // 한 번 응모했으면 다음 고백 뒤엔 안 띄운다
  let warm = null;
  let slowTimer = 0;

  // 미리 불러오기는 별도 iframe으로 한다 — 본 iframe의 load 횟수(=제출 감지)를 섞지 않으려고
  function prewarm() {
    if (warm || entered) return;
    warm = document.createElement('iframe');
    warm.src = FORM_URL;
    warm.title = '';
    warm.tabIndex = -1;
    warm.setAttribute('aria-hidden', 'true');
    warm.style.cssText = 'position:absolute;left:-9999px;top:0;width:360px;height:10px;border:0;visibility:hidden';
    document.body.appendChild(warm);
  }

  function dropWarm() {
    if (!warm) return;
    warm.remove();
    warm = null;
  }

  function open(e) {
    if (entered) return;
    const d = (e && e.detail) || {};
    const q = new URLSearchParams();
    if (d.body) q.set(PREFILL_BODY, d.body);
    if (d.id) q.set(PREFILL_ID, `No.${d.id}${d.nick ? ' ' + d.nick : ''}`);
    const url = `${FORM_URL}&${q}`;
    loads = 0;
    box.hidden = false;
    box.classList.add('wait');
    if (alt) {
      alt.hidden = true;
      alt.href = url.replace('embedded=true&', '');
    }
    clearTimeout(slowTimer);
    slowTimer = setTimeout(() => { if (alt && box.classList.contains('wait')) alt.hidden = false; }, SLOW_MS);
    frame.src = url;
    compose.hidden = true;
    card.hidden = false;
  }

  function close() {
    clearTimeout(slowTimer);
    card.hidden = true;
    compose.hidden = false;
  }

  // 다른 출처라 제출 이벤트는 못 듣는다. 제출하면 iframe이 응답 완료 화면으로 한 번 더 로드되는 걸로 안다
  frame.addEventListener('load', () => {
    if (!frame.getAttribute('src')) return;
    loads += 1;
    if (loads === 1) {
      clearTimeout(slowTimer);
      box.classList.remove('wait');
      dropWarm();
      return;
    }
    entered = true;
    card.classList.add('fin');   // 11/25 흰 판을 걷고 완료 줄 + 카톡 띠만 남긴다
    if (fin) fin.hidden = false;
    // 구글폼 완료 화면(하얀 칸에 '응답이 기록되었습니다')은 다른 출처라 손댈 수 없다 — 통째로 접고 우리 카드에서 완료를 알린다(10/17)
    box.hidden = true;
    card.scrollIntoView({ block: 'start', behavior: 'smooth' });
  });

  if (input) {
    input.addEventListener('focus', prewarm, { once: true });
    input.addEventListener('input', prewarm, { once: true });
  }
  skip.addEventListener('click', close);
  $('cfClose')?.addEventListener('click', close);
  root.addEventListener('cf:posted', open);
})();
