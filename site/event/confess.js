// 「회피자의 고백」 — 모주마 랜딩의 고백 코너(10/14). 화면 틀은 band.html, 서버는 functions/api/confess/
// 실시간 탭: 쪽지가 회전초밥처럼 계속 위로 흐르고(위로 빠진 쪽지는 맨 뒤로 돌아감), 15초마다 새 고백만 받아 흐름에 끼워 넣는다
// 공범순 탭: 전체 누적 「나도 그랬어」 많은 순으로 멈춘 목록
(() => {
  const API = '/api/confess';
  const POLL_MS = 15000;
  const SPEED_PX_PER_SEC = 46;    // 10/14 「너무 느리다」 → 18에서 올림
  const RESUME_AFTER_MS = 2500;   // 손으로 스크롤하거나 누른 뒤 다시 흐르기까지
  const GAP_PX = 12;              // .track의 gap과 같아야 한다
  // 볼록렌즈: 피드 가운데 쪽지는 크고 또렷하게, 위아래 끝으로 갈수록 작아지고 흐려지며 뒤로 눕는다
  const LENS = { minScale: 0.84, minOpacity: 0.28, tiltDeg: 26, perspectivePx: 700 };
  const LIKED_KEY = 'gmc_cf_liked';
  // 닉네임(11/24) — 새로고침 버튼으로만 정한다(직접 입력 없앰). 이 기기에 기억하고 고백할 때 같이 보낸다.
  // 서버(moderation.js)는 NICK_ADJ × FOODS 조합만 받는다 — 두 목록 이름을 똑같이 둘 것
  const NICK_KEY = 'gmc_cf_nick';
  const NICK_ADJ = ['물타는', '존버하는', '풀매수한', '몰빵한', '손절못한', '꽉물린', '저점놓친', '단타치는',
    '추매하는', '익절한', '분할매수', '적립식', '고점에산', '숏신사', '롱쟁이', '대풀롱'];
  // 화살표 두 개가 도는 새로고침(11/24) — Lucide refresh-cw 모양
  const REROLL_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/></svg>';

  const $ = (id) => document.getElementById(id);
  const root = $('confess');
  if (!root) return;
  const feed = $('cfFeed');
  const track = $('cfTrack');
  const form = $('cfForm');
  const input = $('cfInput');
  const msg = $('cfMsg');
  const cnt = $('cfCnt');
  const who = $('cfWho');
  const totalEl = $('cfTotal');
  const tabs = [...root.querySelectorAll('.tabs [data-sort]')];
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const state = { sort: 'live', total: 0, maxId: 0, inView: false, hovering: false, holdUntil: 0, pos: 0 };
  const liked = new Set(readLiked());
  const mine = new Set();   // 이 기기에서 쓴 글 id — 서버가 목록과 함께 준다(11/25 내 글 지우기)

  function readLiked() {
    try { return JSON.parse(localStorage.getItem(LIKED_KEY) || '[]'); } catch { return []; }
  }
  function saveLiked() {
    try { localStorage.setItem(LIKED_KEY, JSON.stringify([...liked].slice(-500))); } catch { /* 사생활 보호 모드 — 무시 */ }
  }

  function el(tag, attrs = {}, ...kids) {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === 'class') node.className = v;
      else if (k === 'text') node.textContent = v;
      else node.setAttribute(k, v);
    }
    node.append(...kids.filter(Boolean));
    return node;
  }

  // 아바타 = 회 한 점·피자 한 조각 3D 아이콘(11/24). 서버에 따로 저장하지 않고
  // 닉네임으로 정한다 — 같은 닉네임은 늘 같은 음식, 주사위로 닉네임을 바꾸면 음식도 바뀐다. 닉네임 없는 옛 고백은 글 번호로 음식과 조합 닉네임을 함께 정한다
  // 랜덤 닉네임 = 매매 습관 + 아바타 음식 이름(11/24 「숏신사문어회」). 그림과 이름이 늘 짝을 이룬다
  const FOODS = [
    ['salmon', '연어회'], ['flounder', '광어회'], ['tuna', '참치회'], ['yellowtail', '방어회'],
    ['snapper', '도미회'], ['rockfish', '우럭회'], ['sweetshrimp', '단새우회'], ['octopus', '문어회'],
    ['pepperoni', '페퍼로니피자'], ['bulgogi', '불고기피자'], ['shrimp', '새우피자'], ['potato', '포테이토피자'],
    ['hawaiian', '하와이안피자'], ['gorgonzola', '고르곤졸라피자'], ['combination', '콤비네이션피자'], ['margherita', '마르게리타피자'],
  ];
  // 닉네임에 음식 이름이 들어 있으면 그 음식, 없으면(직접 입력·옛 고백) 닉네임으로 하나를 고정해서 고른다
  function hashOf(text) {
    let h = 0;
    for (const ch of text) h = (h * 31 + ch.codePointAt(0)) >>> 0;
    return h;
  }
  function foodOf(seed) {
    const text = String(seed);
    const named = FOODS.find(([, name]) => text.includes(name));
    return named ? named[0] : FOODS[hashOf(text) % FOODS.length][0];
  }
  // 닉네임 없는 옛 고백의 이름 — 아바타(foodOf)와 같은 음식이 나오게 같은 해시로 고른다(서버 nickFromSeed와 같은 식)
  function seededNick(seed) {
    const h = hashOf(String(seed));
    return NICK_ADJ[Math.floor(h / FOODS.length) % NICK_ADJ.length] + FOODS[h % FOODS.length][1];
  }
  const avatar = (seed, size) => el('img', { class: 'food', src: `/event/img/food3d/${foodOf(seed)}.webp`, alt: '', width: String(size), height: String(size) });

  function ago(at) {
    const sec = Math.max(0, Math.floor(Date.now() / 1000) - at);
    if (sec < 60) return '방금';
    if (sec < 3600) return `${Math.floor(sec / 60)}분 전`;
    if (sec < 86400) return `${Math.floor(sec / 3600)}시간 전`;
    const d = new Date(at * 1000);
    return `${d.getMonth() + 1}/${d.getDate()}`;
  }

  function slipEl(post, { fresh = false } = {}) {
    const isLiked = liked.has(post.id);
    const amen = el('button', { type: 'button', class: `amen${isLiked ? ' on' : ''}`, 'data-act': 'amen' }, '나도 그랬어 ', el('b', { text: String(post.amen) }));
    const nick = post.nick || seededNick(`#${post.id}`);
    const meta = el('span', {}, avatar(nick, 22), el('b', { class: 'nick', text: nick }),
      el('time', { text: ago(post.at), 'data-at': String(post.at) }),
      // 신고는 작은 회색 「신고」 글자(10/18 — 깃발 아이콘에서 되돌림). 누르면 확인창
      // 내 글이면 「신고」 자리에 「삭제」(11/25)
      mine.has(post.id)
        ? el('button', { type: 'button', class: 'rep', 'data-act': 'delete', 'aria-label': '내 고백 삭제하기', text: '삭제' })
        : el('button', { type: 'button', class: 'rep', 'data-act': 'report', 'aria-label': '이 고백 신고하기', text: '신고' }));
    const node = el('div', { class: `slip${fresh ? ' in' : ''}`, 'data-id': String(post.id) },
      el('p', { text: post.body }), el('div', { class: 'ft' }, meta, amen));
    return node;
  }

  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  function randomNick(except = '') {
    for (;;) {
      const nick = `${pick(NICK_ADJ)}${pick(FOODS)[1]}`;
      if (nick !== except) return nick;
    }
  }
  const isRandomNick = (nick) => NICK_ADJ.some((a) => nick.startsWith(a) && FOODS.some(([, f]) => nick === a + f));
  function readNick() {
    try {
      const saved = String(localStorage.getItem(NICK_KEY) || '').trim();
      return isRandomNick(saved) ? saved : '';   // 예전 형식·직접 지은 이름은 버리고 새로 뽑는다
    } catch { return ''; }
  }
  function saveNick(nick) {
    try { localStorage.setItem(NICK_KEY, nick); } catch { /* 사생활 보호 모드 — 이번 방문만 쓴다 */ }
  }
  const me = { nick: readNick() };
  if (!me.nick) { me.nick = randomNick(); saveNick(me.nick); }

  // 내 이름표: 음식 아이콘 + 닉네임 + 바로 옆 새로고침(돌아가는 화살표)
  function renderWho() {
    const reroll = el('button', { type: 'button', class: 'reroll', 'data-nick': 'reroll', 'aria-label': '닉네임 새로 뽑기', title: '닉네임 새로 뽑기' });
    reroll.innerHTML = REROLL_SVG;
    who.replaceChildren(avatar(me.nick, 30), el('b', { class: 'nm', text: me.nick }), reroll);
  }
  function rerollNick() {
    me.nick = randomNick(me.nick);
    saveNick(me.nick);
    renderWho();
    const btn = who.querySelector('.reroll');
    btn.focus({ focusVisible: false });
    btn.classList.add('spin');
  }
  who.addEventListener('click', (e) => {
    if (e.target.closest('[data-nick]')?.dataset.nick === 'reroll') rerollNick();
  });
  renderWho();

  // 「실시간 고백」 옆 전체 개수(10/16). 서버 개수는 목록을 받을 때만 오고, 그 사이엔 새로 보인 글만큼 더한다.
  // 캐시가 몇 초 늦어 방금 쓴 내 글이 빠질 수 있으니 줄어들지는 않게 한다
  function setTotal(n) {
    state.total = Math.max(state.total, n);
    totalEl.textContent = state.total ? `총 ${state.total.toLocaleString('ko-KR')}개` : '';
  }

  function showEmpty(text) {
    track.replaceChildren(el('p', { class: 'empty', text }));
  }

  function renderList(posts) {
    if (!posts.length) {
      showEmpty(state.sort === 'top' ? '오늘은 아직 공범이 없어요. 최신순 탭에서 「나도 그랬어」를 눌러주세요' : '아직 아무도 고백하지 않았어요. 첫 고백을 남겨주세요');
      return;
    }
    track.replaceChildren(...posts.map((p) => slipEl(p)));
    feed.scrollTop = 0;
    state.pos = 0;
  }

  async function api(path, opts = {}) {
    const res = await fetch(path, { credentials: 'same-origin', ...opts });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw Object.assign(new Error(data.error || `HTTP ${res.status}`), { userMessage: data.error, retryAfter: Number(data.retryAfter) || 0, field: data.field });
    return data;
  }

  async function loadList() {
    try {
      const data = await api(`${API}?sort=${state.sort}`);
      (data.me?.mine || []).forEach((id) => mine.add(id));
      if (Number.isInteger(data.total)) setTotal(data.total);
      if (state.sort === 'live') state.maxId = data.posts.reduce((m, p) => Math.max(m, p.id), state.maxId);
      renderList(data.posts);
    } catch (err) {
      console.warn('고백 목록을 불러오지 못했어요', err);
      showEmpty('고백을 불러오지 못했어요. 잠시 후 새로고침해 주세요');
    }
  }

  // 새 고백은 지금 보이는 맨 아래 바로 뒤에 넣는다 → 곧 아래에서 올라온다
  function insertIncoming(node) {
    track.querySelector('.empty')?.remove();
    const bottom = feed.scrollTop + feed.clientHeight;
    const next = [...track.children].find((c) => c.offsetTop > bottom);
    track.insertBefore(node, next || null);
  }

  // 내가 쓴 고백은 지금 보이는 맨 위에 넣어 바로 보이게 한다
  function insertMine(node) {
    track.querySelector('.empty')?.remove();
    const top = feed.scrollTop;
    const first = [...track.children].find((c) => c.offsetTop + c.offsetHeight > top);
    track.insertBefore(node, first || null);
    if (first) { feed.scrollTop = Math.max(0, node.offsetTop - (feed.clientHeight - node.offsetHeight) / 2); state.pos = feed.scrollTop; }
  }

  async function poll() {
    if (state.sort !== 'live' || !state.inView || document.hidden || !state.maxId) return;
    try {
      const data = await api(`${API}?since=${state.maxId}`);
      for (const p of data.posts) {
        state.maxId = Math.max(state.maxId, p.id);
        if (track.querySelector(`[data-id="${p.id}"]`)) continue;
        insertIncoming(slipEl(p, { fresh: true }));
        setTotal(state.total + 1);
      }
    } catch (err) {
      console.warn('새 고백을 받지 못했어요', err);
    }
  }

  // ── 볼록렌즈 ── 보이는 쪽지만 계산한다(가운데로부터 거리 d: 0=정중앙, 1=위아래 끝)
  // 공범순은 순위표라 렌즈 없이 평평하게 나열한다(10/15 — 가운데 초점이면 1등이 흐려진다)
  function applyLens() {
    const half = feed.clientHeight / 2;
    if (!half) return;
    if (state.sort === 'top') {
      for (const c of track.children) { c.style.transform = ''; c.style.opacity = ''; }
      return;
    }
    const center = feed.scrollTop + half;
    // 위치를 먼저 다 읽고 나서 한꺼번에 쓴다 — 읽기·쓰기를 섞으면 쪽지마다 레이아웃을 다시 계산해 흐름이 굼떠진다
    const slips = [...track.children].map((c) => [c, (c.offsetTop + c.offsetHeight / 2 - center) / half]);
    for (const [c, raw] of slips) {
      const d = Math.max(-1.2, Math.min(1.2, raw));
      if (Math.abs(d) > 1.15) { c.style.opacity = '0'; continue; }
      const k = Math.min(1, d * d);
      const scale = 1 - (1 - LENS.minScale) * k;
      c.style.transform = `perspective(${LENS.perspectivePx}px) rotateX(${(-d * LENS.tiltDeg).toFixed(2)}deg) scale(${scale.toFixed(3)})`;
      c.style.opacity = (1 - (1 - LENS.minOpacity) * k).toFixed(3);
    }
  }

  // ── 회전초밥 컨베이어 ──
  const hold = (ms = RESUME_AFTER_MS) => { state.holdUntil = performance.now() + ms; };
  let last = performance.now();
  function tick(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    const canRun = state.sort === 'live' && state.inView && !document.hidden && !state.hovering
      && now > state.holdUntil && track.scrollHeight > feed.clientHeight + 8;
    if (canRun) {
      state.pos += SPEED_PX_PER_SEC * dt;
      const first = track.firstElementChild;
      if (first && first.offsetTop + first.offsetHeight < state.pos) {
        const shift = first.offsetHeight + GAP_PX;
        track.appendChild(first);   // 위로 빠진 쪽지는 맨 뒤로 — 끊김 없이 돈다
        state.pos -= shift;
      }
      feed.scrollTop = state.pos;
    } else {
      state.pos = feed.scrollTop;   // 손으로 움직인 위치에서 다시 흐른다
    }
    applyLens();
    requestAnimationFrame(tick);
  }

  // ── 이벤트 ──
  // 넓은 칸이지만 고백은 한 줄짜리 — 엔터는 줄바꿈 대신 올리기(한글 조합 중 엔터는 무시)
  const MAX_CHARS = Number(input.maxLength) || 80;
  const RETRY_COUNTDOWN_MAX_SEC = 10;   // 이보다 길게 기다리라는 응답(시간당 상한)은 안내 문구만
  const showCount = () => { cnt.textContent = `${input.value.length}/${MAX_CHARS}`; };
  input.addEventListener('input', showCount);
  input.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || e.shiftKey || e.isComposing) return;
    e.preventDefault();
    form.requestSubmit();
  });
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const body = input.value.trim();
    if (!body) { msg.textContent = '고백할 내용을 적어주세요'; input.focus(); return; }
    const btn = form.querySelector('button');
    const label = btn.textContent;
    btn.disabled = true;
    btn.textContent = '올리는 중';   // 10/23 AI 검수가 1~3초 걸려서 누른 게 먹혔는지 보이게
    msg.textContent = '';
    try {
      const { post } = await api(API, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ body, nick: me.nick }) });
      input.value = '';
      showCount();
      if (state.sort !== 'live') switchSort('live');
      state.maxId = Math.max(state.maxId, post.id);
      mine.add(post.id);
      insertMine(slipEl(post, { fresh: true }));
      setTotal(state.total + 1);
      hold(4000);
      root.dispatchEvent(new CustomEvent('cf:posted', { detail: { id: post.id, body: post.body, nick: post.nick || me.nick } }));   // 응모 카드(entry.js)가 받는다
    } catch (err) {
      msg.textContent = err.userMessage || '고백을 올리지 못했어요. 잠시 후 다시 해주세요';
      if (err.field === 'nick') rerollNick();   // 서버가 닉네임을 막으면(목록이 바뀐 경우 등) 새로 뽑아 둔다
      // AI 검사가 밀렸을 때(11/19) — 쓴 글은 그대로 두고 버튼에 남은 초를 보여 주다 다시 누를 수 있게 연다
      if (err.retryAfter > 0 && err.retryAfter <= RETRY_COUNTDOWN_MAX_SEC) {
        await countdown(btn, err.retryAfter);
        if (msg.textContent === err.userMessage) msg.textContent = '';
      }
    } finally {
      btn.disabled = false;
      btn.textContent = label;
    }
  });

  async function countdown(btn, sec) {
    for (let left = sec; left > 0; left -= 1) {
      btn.textContent = `${left}초 뒤 다시`;
      await new Promise((r) => setTimeout(r, 1000));
    }
  }

  track.addEventListener('click', async (e) => {
    const btn = e.target.closest('button[data-act]');
    if (!btn) return;
    const slip = btn.closest('.slip');
    const id = Number(slip.dataset.id);
    hold();
    if (btn.dataset.act === 'amen') {
      // 한 번 더 누르면 취소(10/15). 응답 오기 전 연타는 무시한다
      if (btn.dataset.busy) return;
      const b = btn.querySelector('b');
      const before = Number(b.textContent);
      const wasOn = liked.has(id);
      const setOn = (on, count) => {
        if (on) liked.add(id); else liked.delete(id);
        saveLiked();
        btn.classList.toggle('on', on);
        b.textContent = String(count);
      };
      btn.dataset.busy = '1';
      setOn(!wasOn, Math.max(0, before + (wasOn ? -1 : 1)));
      try {
        const data = await api(`${API}/amen`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id, on: !wasOn }) });
        setOn(data.on, data.amen);   // 서버가 안 세었으면(같은 IP 상한) 눌림 표시를 되돌린다(11/19)
      } catch (err) {
        setOn(wasOn, before);
        console.warn('공감을 바꾸지 못했어요', err);
      } finally {
        delete btn.dataset.busy;
      }
      return;
    }
    if (btn.dataset.act === 'delete') {
      if (!window.confirm('이 고백을 삭제할까요?')) return;
      btn.disabled = true;
      try {
        await api(`${API}/delete`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id }) });
        mine.delete(id);
        slip.remove();
        state.total = Math.max(0, state.total - 1);
        totalEl.textContent = state.total ? `총 ${state.total.toLocaleString('ko-KR')}개` : '';
        if (!track.querySelector('.slip')) showEmpty('아직 아무도 고백하지 않았어요. 첫 고백을 남겨주세요');
      } catch (err) {
        btn.disabled = false;
        window.alert(err.userMessage || '삭제하지 못했어요. 잠시 후 다시 해주세요');
      }
      return;
    }
    // 숨김 기준(3회)은 알리지 않는다 — 접수만 안내(10/18)
    if (!window.confirm('이 고백을 신고할까요?')) return;
    btn.disabled = true;
    try {
      const data = await api(`${API}/report`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id }) });
      if (data.hidden) slip.remove();
      else btn.textContent = '신고함';
      window.alert('신고가 접수되었어요');
    } catch (err) {
      btn.disabled = false;
      window.alert(err.userMessage || '신고하지 못했어요. 잠시 후 다시 해주세요');
    }
  });

  function switchSort(sort) {
    state.sort = sort;
    tabs.forEach((t) => {
      const on = t.dataset.sort === sort;
      t.classList.toggle('on', on);
      t.setAttribute('aria-selected', String(on));
    });
  }
  tabs.forEach((t) => t.addEventListener('click', () => {
    if (t.dataset.sort === state.sort) return;
    switchSort(t.dataset.sort);
    loadList();
  }));

  feed.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') state.hovering = true; });
  feed.addEventListener('pointerleave', () => { state.hovering = false; });
  ['wheel', 'touchstart', 'pointerdown', 'focusin'].forEach((ev) => feed.addEventListener(ev, () => hold(), { passive: true }));
  // 입력칸 클릭 때 피드를 멈추던 hold(6000)은 뺐다 — 쓰는 동안에도 고백이 흐르게(11/25)

  new IntersectionObserver(([entry]) => { state.inView = entry.isIntersecting; }, { threshold: 0.15 }).observe(root);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) poll(); });

  loadList();
  setInterval(poll, POLL_MS);
  // 「방금」「3분 전」이 그대로 굳지 않게 1분마다 다시 쓴다
  setInterval(() => track.querySelectorAll('.slip time').forEach((t) => { t.textContent = ago(Number(t.dataset.at)); }), 60000);
  if (!reduceMotion) requestAnimationFrame(tick);
})();
