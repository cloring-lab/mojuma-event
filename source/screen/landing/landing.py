# -*- coding: utf-8 -*-
"""'모르면 주식하지 마라'(구 모르면 주식하지 마라·미국주식 기초 백서) + '모르면 미장하지 마라' 시리즈 랜딩 + 큐레이션.
레이아웃 문법 = folin.co (풀블리드 키컬러 밴드 · 비대칭 이미지 히어로 · 오버랩 흰 카드 ·
질문형 pill 캐러셀). 색은 GMC 키컬러(라임 #D3FF30 + 검정)만 사용."""
import json, html, os, re

BASE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(BASE, 'public')  # 저장소 이관(11/18): 산출물은 바로 옆 public/
DATA = json.load(open(os.path.join(BASE, 'data.json')))
ART = 'https://www.joongang.co.kr/gmc/article/'
# 읽는 시간 표시용 시계 아이콘 (currentColor)
CLK = ('<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.9" '
       'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
       '<circle cx="8" cy="8" r="6.3"/><path d="M8 4.6V8l2.3 1.5"/></svg>')

BG    = '#EBEDEC'   # folin 배경 톤
CARD  = '#FFFFFF'
INK   = '#111111'
SUB   = '#5B5C66'
MUT   = '#8E909B'
LIME  = '#D3FF30'   # GMC 키컬러
LINE  = '#DFE1E0'

HOOK = {
    '01': 'CPI 발표날 왜 내 주식이 -5% 될까?',
    '02': '고용 좋다는데 왜 내 계좌는 파랄까?',
    '03': '미국 GDP의 70%는 소비다',
    '04': '기업 건강을 재는 지표, PMI',
    '05': '집 짓는 것만 봐도 경기가 읽힌다',
    '06': '달러가 약해지면 내 미국 주식은?',
    '07': '매파? 비둘기파? 헷갈리는 금리 용어',
}
BY = {s['no']: s for s in DATA}
KO = {n: BY[n]['ko'] for n in BY}


def terms(no, limit=99):
    return ' · '.join(
        re.sub(r'^[①②③④⑤]\s*', '', it['name']).split('(')[0].strip()
        for it in BY[no]['items'][:limit])


COLLAGE = {n: 'c' + n for n in ('01', '02', '03', '04', '05', '06', '07')}


def sechead(title, desc='', right='', rcls=''):
    """섹션 타이틀 — 사이트 전체가 같은 문법을 쓴다(윗선 · 제목 · 설명 · 우측 슬롯)."""
    d = f'<div class=d>{desc}</div>' if desc else ''
    r = f'<div class="r {rcls}">{right}</div>' if right else ''
    return f'<div class=sh><div class=l><div class=t>{title}</div>{d}</div>{r}</div>'


# 읽는 시간(분) — 2026-09-28 본문 실측: 공백 제외 글자수 ÷ 분당 500자 + 이미지 1장당 10초, 반올림
# (끝의 What's Next 목차·사진 출처·바이라인 제외)
READ_MIN = {'01': 8, '02': 6, '03': 8, '04': 8, '05': 8, '06': 7, '07': 9}


def grid(nos):
    """시리즈 카드 — 7편 모두 같은 크기·같은 텍스트 위계."""
    out = ''
    for no in nos:
        s = BY[no]
        out += f"""<a class=cell href="{ART}{s['id']}" target=_blank>
<div class=meta><span class=tag><i>{no}</i>{s['ko']}</span>
<h3>{html.escape(HOOK[no])}</h3></div>
<div class=ph><img src="/img/{COLLAGE[no]}.jpg" alt="">
<span class=rt>{CLK}{READ_MIN[no]}분</span></div></a>"""
    return out


# [모르면 미장하지 마라] — 기사 id가 있는 편만 링크 카드(<a>), 없는 편은 누를 수 없는 div.
# 제목: ①~⑥은 카드용 후킹 제목(①~③ 2026-10-06 확정, ④~⑥ 10-13 출고 반영, 기사 본문 사례·숫자 기반), 나머지는 실제 기사 제목 — 제목을 모르는 ④~⑦은 "10분짜리 ○○편".
# 썸네일은 디자이너 납품본(2026-09-28, 커버스토리+①~⑦ 8장, 검흰 교차) → img/mj0~mj7.jpg.
# 흰 판(①③⑤⑦)은 같은 날 바탕 #F4F2F0 안팎으로 맞춘 최종본으로 교체
MOJUMA = [
    ('', '프롤로그', '주식은 샀는데, 공부는 미룬 당신에게', 'mj0', '25464697'),
    ('01', '환율편', '주가 20% 올랐는데 내\u00a0돈은 왜 줄지?', 'mj1', '25464803'),
    ('02', 'ETF편', 'SPY, VOO, IVV 중 뭘 사야 할까?', 'mj2', '25464907'),
    ('03', '배당편', '배당 재투자, 10년 뒤 2700만원 차이', 'mj3', '25465040'),
    ('04', '세금편', '엔비디아로 1000만원 벌면 세금은?', 'mj4', '25468490'),
    ('05', '실적·공시편', '매출 10조원이 ‘실망’인 이유', 'mj5', '25468623'),
    ('06', '투자정보편', '내 종목 7% 급락, 어디부터 볼까?', 'mj6', '25468753'),
]


# 읽는 시간(분) — 2026-10-06 본문 실측(READ_MIN과 같은 방식). 기사 없는 편은 시리즈 기준 10분
MJ_READ = {'mj0': 9, 'mj1': 8, 'mj2': 10, 'mj3': 11, 'mj4': 9, 'mj5': 9, 'mj6': 9}


def mojuma():
    out = ''
    for no, tag, title, img, aid in MOJUMA:
        num = f'<i>{no}</i>' if no else ''
        open_, close = ((f'<a class=mj href="{ART}{aid}" target=_blank>', '</a>') if aid
                        else ('<div class=mj>', '</div>'))
        out += (f'{open_}<div class=meta><span class=tag>{num}{tag}</span>'
                f'<h3>{html.escape(title)}</h3></div>'
                f'<div class=ph><img src="/img/{img}.jpg" alt="">'
                f'<span class=rt>{CLK}{MJ_READ.get(img, 10)}분</span></div>{close}')
    return out


def index():
    out = ''
    for x in DATA:
        out += (f'<a class=ix href="{ART}{x["id"]}" target=_blank>'
                f'<span class=n>{x["no"]}</span>'
                f'<span class=t><span class=hl>{x["ko"]}지표</span></span></a>')
    return out


def nextlist():
    """[모르면 미장하지 마라] 목차 — MOJUMA(카드)와 같은 목록. 기사 id가 있는 편만 링크, 나머지는 '곧 공개' 톤."""
    out = ''
    for no, tag, _t, _img, aid in MOJUMA:
        num = f'<span class=n>{no}</span>' if no else ''  # 프롤로그는 번호 없이 왼쪽 정렬
        if aid:
            out += (f'<a class=ix href="{ART}{aid}" target=_blank>{num}'
                    f'<span class=t><span class=hl>{tag}</span></span></a>')
        else:
            out += f'<div class="ix soon">{num}<span class=t>{tag}</span></div>'
    return out


CIRCLED = {'01': '①', '02': '②', '03': '③', '04': '④',
           '05': '⑤', '06': '⑥', '07': '⑦'}


# 구매 전환 실험(10/23, 미리보기 전용) — MJ_OFFER=1 이면 오퍼 카드·하단 고정 바를 넣고 운영 public 대신 offer_preview/ 에 쓴다
OFFER = os.environ.get('MJ_OFFER') == '1'
BUY = 'https://www.joongang.co.kr/gmc/purchase/main'
ARR = ('<svg viewBox="0 0 24 24" fill=none stroke=currentColor stroke-width=2.4>'
       '<path d="M5 12h14M13 6l6 6-6 6"/></svg>')
OFFER_CSS = f"""
/* 오퍼 — 히어로 바로 아래. 가격 카드 2장 + 검정 버튼 하나 */
.ofr{{margin:6px 0 18px;background:{CARD};border-radius:14px;padding:34px 40px;
 display:grid;grid-template-columns:1fr 1.25fr;gap:36px;align-items:center}}
.ofr h2{{font-size:34px;font-weight:800;line-height:1.25;letter-spacing:-.8px}}
.ofr h2 .hl{{background-size:100% 100%;padding:0 .1em;margin:0 -.1em}}
.ofr p{{margin-top:12px;font-size:16px;line-height:1.6;color:#55575F;letter-spacing:-.02em;word-break:keep-all;text-wrap:balance}}
.ofr .pl{{display:grid;grid-template-columns:1fr 1fr;gap:12px}}
.ofr .pc{{border:1px solid {LINE};border-radius:10px;padding:18px 18px 16px}}
.ofr .pc em{{font-style:normal;font-size:13px;font-weight:700;color:{MUT};letter-spacing:-.02em}}
.ofr .pc b{{display:block;margin-top:8px;font-size:24px;font-weight:900;letter-spacing:-.02em}}
.ofr .pc span{{display:block;margin-top:6px;font-size:13px;font-weight:600;color:#55575F;letter-spacing:-.02em;line-height:1.45}}
.ofr .go{{grid-column:1/-1;display:flex;align-items:center;justify-content:center;gap:8px;margin-top:2px;
 background:{INK};color:#fff;font-size:16px;font-weight:800;padding:16px 24px;border-radius:8px;letter-spacing:-.02em}}
.ofr .go svg{{width:16px;height:16px;transition:transform .2s}}
.ofr .go:hover svg{{transform:translateX(3px)}}
/* 모주마팩 — 오퍼 카드 바로 아래, 구독 사은품 예고 */
.gd{{margin:0 0 18px;background:{CARD};border-radius:14px;padding:34px 40px;
 display:grid;grid-template-columns:1fr 1.25fr;gap:36px;align-items:center}}
.gd .bd{{display:inline-block;font-size:12.5px;font-weight:800;letter-spacing:-.02em;padding:6px 11px;
 border-radius:999px;box-shadow:inset 0 0 0 1.5px {INK}}}
.gd h3{{margin-top:14px;font-size:28px;font-weight:700;line-height:1.36;letter-spacing:-.8px}}
.gd ul{{margin-top:18px;list-style:none;border-top:1px solid {LINE}}}
.gd li{{display:flex;gap:12px;align-items:baseline;padding:11px 0;border-bottom:1px solid {LINE};
 font-size:15px;font-weight:700;letter-spacing:-.02em}}
.gd li i{{font-style:normal;font-size:12px;font-weight:800;color:{MUT};width:18px}}
.gd img{{width:100%;display:block;border-radius:8px;background:#DCDDD9}}
@media(max-width:900px){{
 .gd{{grid-template-columns:1fr;gap:18px;padding:22px 20px}}
 .gd .vis{{order:-1}} .gd h3{{font-size:23px;margin-top:12px}} .gd li{{font-size:14px;padding:10px 0}}
}}
/* 하단 고정 바 — 오퍼 카드를 지나 내려가면 올라온다 */
.sbar{{position:fixed;left:0;right:0;bottom:0;z-index:50;background:{INK};color:#fff;
 transform:translateY(110%);transition:transform .32s cubic-bezier(.16,1,.3,1);
 padding-bottom:env(safe-area-inset-bottom)}}
.sbar.on{{transform:none}}
.sbar .wrap{{display:flex;align-items:center;gap:14px;height:62px}}
.sbar .t{{font-size:15.5px;font-weight:700;letter-spacing:-.02em}}
.sbar .t b{{font-weight:900;color:{LIME}}}
.sbar .c{{margin-left:auto;display:flex;align-items:center;gap:6px;background:#fff;color:{INK};
 font-size:14px;font-weight:800;padding:10px 16px;border-radius:8px;letter-spacing:-.02em}}
.sbar .c svg{{width:14px;height:14px}}
body.sbp footer{{padding-bottom:110px}}
@media(max-width:900px){{
 .ofr{{grid-template-columns:1fr;gap:20px;padding:26px 20px 20px}}
 .ofr h2{{font-size:27px}} .ofr p{{font-size:15px;margin-top:9px}}
 .ofr .pl{{gap:8px}} .ofr .pc{{padding:14px 13px 13px}}
 .ofr .pc b{{font-size:20px}} .ofr .pc span{{font-size:12px}}
 .sbar .wrap{{height:58px;gap:10px}} .sbar .t{{font-size:14px}} .sbar .c{{font-size:13.5px;padding:9px 13px}}
}}
""" if OFFER else ''
OFFER_HTML = f"""<div class=ofr id=of><div><h2>첫 3개월은<br><span class=hl>0원</span>이에요</h2>
<p>모르면 미장하지 마라 전편부터 GMC 오리지널, 블룸버그 뉴스까지 다 읽을 수 있어요.</p></div>
<div class=pl><div class=pc><em>월 정기</em><b>3개월 0원</b><span>이후 월 9,900원<br>12개월 할인가</span></div>
<div class=pc><em>연 정기</em><b>연 69,000원</b><span>한 달에 5,750원꼴</span></div>
<a class="of go" href="{BUY}" target=_blank>3개월 무료로 시작하기 {ARR}</a></div></div>""" if OFFER else ''
GD_HTML = """<div class=gd><div><span class=bd>11월 중순 오픈 예정</span>
<h3>구독하면<br>모주마팩을 보내드려요</h3>
<ul><li><i>01</i>2주 완성 미국주식 학습지</li><li><i>02</i>필자 손편지 엽서</li>
<li><i>03</i>다 푼 날 붙이는 스티커</li><li><i>04</i>밑줄 쫙 형광펜</li></ul></div>
<div class=vis><img src="/img/workbook_d01.jpg" alt="모주마 학습지 DAY 01 환율 문제와 해설" loading=lazy></div></div>""" if OFFER else ''
SB_HTML = f"""<div class=sbar id=sb><div class=wrap><span class=t>첫 3개월 <b>0원</b>으로 전편 보기</span>
<a class="sb c" href="{BUY}" target=_blank>시작하기 {ARR}</a></div></div>
<script>
// 오퍼 카드가 화면 위로 지나가면 바를 올리고, 마무리 박스가 보이면 내린다(겹치지 않게)
(function(){{
 var of=document.getElementById('of'),sb=document.getElementById('sb'),end=document.querySelector('.end');
 if(!of||!sb||!('IntersectionObserver' in window))return;
 document.body.classList.add('sbp');
 var past=false,atEnd=false;
 function up(){{sb.classList.toggle('on',past&&!atEnd);}}
 new IntersectionObserver(function(es){{es.forEach(function(e){{past=!e.isIntersecting&&e.boundingClientRect.top<0;up();}});}}).observe(of);
 if(end)new IntersectionObserver(function(es){{es.forEach(function(e){{atEnd=e.isIntersecting;up();}});}}).observe(end);
}})();
</script>""" if OFFER else ''

# 고백 코너 자리 — build/build.py가 이 표식을 회피자의 고백 띠로 갈아 끼운다
CONFESS_SLOT = '<!--CONFESS-->'

# 11/25 히어로 제목이 폰 첫 화면에서 얇게 나왔다 굵어지던 문제 — Pretendard Black 800KB가 늦게 와서
# 시스템 글꼴로 먼저 그렸다가 바뀌던 것. 제목 글자만 뽑은 2KB 조각을 페이지에 박아 첫 화면부터 굵게 그린다.
# 제목 문구를 바꾸면 pyftsubset으로 hero_h1_xb.woff2(Pretendard-ExtraBold)를 다시 뽑을 것(build.py HERO_TO 문구 포함)
import base64
HERO_FONT = base64.b64encode(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "hero_h1_xb.woff2"), "rb").read()).decode()
import seo  # canonical·JSON-LD·robots/sitemap/llms/404 (2026-10-22)
DESC = '환율·세금·물가·금리 A to Z. 알쏭달쏭한 경제지표부터 더 똑똑하게 투자하는 법까지. 모르면 주식하지 마라.'
SEO_ITEMS = seo.series_items(MOJUMA, DATA, CIRCLED, ART)
SEO_HEAD = seo.head_tags(DESC, SEO_ITEMS)

# 11/29 링크 미리보기를 이벤트 페이지용으로 새로 짬(옛 미리보기는 gmc-mojuma-v1에만). og-event.jpg = 히어로(GMC 머리 띠 포함) 1200×600.
# ⚠️ 운영 교체(surgery→main) 때 OG_HOST를 "https://mojuma.globalmoneyclub.co.kr"로 바꿀 것 — 지금은 surgery에서 미리보기 확인용
OG_HOST = "https://mojuma.globalmoneyclub.co.kr"

HTML = f"""<!doctype html><html lang=ko><meta charset=utf-8>
<meta name=viewport content="width=device-width,initial-scale=1">
<title>모르면 미국 주식하지 마라 | Global Money Club</title>
<meta name=description content="환율·세금·물가·금리 A to Z. 알쏭달쏭한 경제지표부터 더 똑똑하게 투자하는 법까지. 모르면 주식하지 마라.">
{SEO_HEAD}
<link rel=icon href=/favicon.ico sizes=any><link rel=icon href=/icon-v6.svg type=image/svg+xml>
<link rel=apple-touch-icon href=/apple-touch-icon.png>
<link rel=preconnect href="https://cdn.jsdelivr.net" crossorigin>
<link rel=stylesheet href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/static/pretendard.css">
<meta property=og:type content=website>
<meta property=og:title content="미국 주식 기초, 2주 완성 학습지로 끝 | Global Money Club">
<meta property=og:description content="첫 달 0원에 시작하고 모르면 주식하지 마라 학습지 받아보세요. 댓글 하나만 남겨도 회·피자 기프티콘 추첨.">
<meta property=og:image content="{OG_HOST}/og-event.jpg?v=9">
<meta property=og:image:width content=1200>
<meta property=og:image:height content=600>
<meta property=og:url content="https://mojuma.globalmoneyclub.co.kr/">
<meta property=og:site_name content="Global Money Club">
<meta name=twitter:card content=summary_large_image>
<meta name=twitter:title content="미국 주식 기초, 2주 완성 학습지로 끝 | Global Money Club">
<meta name=twitter:description content="첫 달 0원에 시작하고 모르면 주식하지 마라 학습지 받아보세요. 댓글 하나만 남겨도 회·피자 기프티콘 추첨.">
<meta name=twitter:image content="{OG_HOST}/og-event.jpg?v=9">
<style>
@font-face{{font-family:PretendardH1;font-weight:800;font-display:block;src:url(data:font/woff2;base64,{HERO_FONT}) format("woff2")}}
*{{margin:0;padding:0;box-sizing:border-box}}
body{{background:{BG};color:{INK};
 font-family:Pretendard,-apple-system,"Apple SD Gothic Neo",system-ui,sans-serif;
 letter-spacing:-.02em;-webkit-font-smoothing:antialiased}}
a{{color:inherit;text-decoration:none}}
img{{display:block;width:100%;height:100%;object-fit:cover}}
.wrap{{max-width:1180px;margin:0 auto;padding:0 24px}}

/* 헤더 */
header{{background:{INK};position:sticky;top:0;z-index:60}}  /* 11/25 헤더 고정(중앙 theart 배너 페이지처럼) */
html{{scroll-padding-top:62px}}
html,body{{overflow-x:clip}}  /* 11/25 모바일 좌우 흔들림 — 키링 묶음(.vz)이 오른쪽으로 5px 넘쳐 페이지가 옆으로 밀리던 것. hidden은 sticky를 깨서 clip */
header .wrap{{display:flex;align-items:center;height:62px;gap:14px}}
header .lg{{display:flex;align-items:center}}
header .lg img{{height:24px;width:auto;display:block}}
header .sub{{margin-left:auto;background:{LIME};color:{INK};font-size:12.5px;font-weight:700;
 padding:8px 15px;border-radius:999px}}

/* 히어로 — sherwood 톤(오프화이트·초굵은 헤드라인·hairline) */
.lede{{padding:0 0 30px;
 display:grid;grid-template-columns:1.04fr .96fr;column-gap:48px;align-items:center}}
.lmain{{min-width:0;padding-top:52px;align-self:start}}  /* 11/26 제목 위치 원복 — 소개글이 빠진 뒤 참 묶음 높이에 맞춰 세로 가운데로 내려가 있던 것 */

/* 키링 — 위에서 내려와 찰랑거림 */
/* 끈이 상단 검정 바에 딱 붙도록 margin 0 + 끈을 바 밑으로 6px 밀어 넣음(흔들려도 틈 안 생김) */
.vz{{position:relative;height:384px;align-self:start;margin-top:0}}
.chm{{position:absolute;top:0;left:var(--l);width:var(--w);
 transform-origin:var(--px) 0;
 animation:sway var(--dur) ease-in-out var(--dl) infinite alternate}}
.chm .cd{{position:absolute;top:-6px;left:var(--px);width:2px;height:calc(var(--cord) + 6px);
 margin-left:-1px;background:linear-gradient(#B9BAC1,#8E909B)}}
.chm .pd{{display:block;position:relative;margin-top:var(--cord)}}
/* 그림자는 이미지에 구워 넣음(make_charms.py). CSS drop-shadow는 흔들리는 참 안에서 사파리가 네모를 칠한다(11/18 맥북 재발). 여백만큼 음수 margin으로 원래 자리에 맞춘다 */
.chm img{{display:block;height:auto}}
/* 호버 때 빨라지는 건 아래 스크립트가 재생 속도로 처리(animation-duration을 바꾸면 진행 위치가 다시 계산돼 참이 순간이동함, 11/18) */
@keyframes sway{{from{{transform:rotate(calc(var(--amp)*-1))}}to{{transform:rotate(var(--amp))}}}}
.ixw{{display:grid;grid-template-columns:1fr 1fr;column-gap:44px}}
.ixh{{margin-bottom:9px;font-size:13.5px;font-weight:800;letter-spacing:-.02em}}
.idx{{border-top:1px solid {INK}}}
.ix.soon{{color:{MUT};border-bottom-style:dashed}}
.ix.soon .t{{font-weight:700}}
.ix.soon .c{{font-weight:400}}
.ix{{display:flex;align-items:baseline;gap:10px;padding:13px 0;
 border-bottom:1px solid #DFE1E0;font-size:14.5px}}
.ix .n{{font-size:10.5px;font-weight:700;color:{MUT};letter-spacing:.04em}}
.ix .t{{font-weight:700;letter-spacing:-.02em}}
.ix .c{{margin-left:auto;font-size:11px;color:{MUT}}}
h1{{font-family:PretendardH1,Pretendard,-apple-system,"Apple SD Gothic Neo",system-ui,sans-serif;font-size:min(58px,4.2vw);font-weight:800;line-height:1.25;letter-spacing:-.8px;white-space:nowrap;
 animation:rise .46s cubic-bezier(.16,1,.3,1) .08s both}}
@keyframes rise{{from{{opacity:0;transform:translateY(14px)}}to{{opacity:1;transform:none}}}}
@media(prefers-reduced-motion:reduce){{
 h1{{animation:none}} .h1a{{animation:none;background-size:100% 100%}}
 .ser .sh .t .hl.hlw,.toc .sh .t .hl.hlw{{transition:none;background-size:100% 100%}}
 .chm{{animation:none}}}}
/* 인트로 — 사이트 리드 문단 */
.intro{{margin:30px 0 0;max-width:620px;line-height:1.7;font-size:23px;
 font-weight:500;letter-spacing:-.02em;color:#3E4046}}
.intro p+p{{margin-top:36px}}  /* 11/26 문단 사이 더 넓게 15→36 */
.intro p{{white-space:nowrap}}
.intro b{{font-weight:800;color:{INK}}}
.intro .nw{{white-space:nowrap}}  /* 시리즈 이름이 [모르면 / 주식하지]로 끊기지 않게 */
.intro .el{{position:relative;top:-.247em}}  /* 11/26 말줄임표를 가운뎃점 높이로, 뒤에 바닥 마침표 하나 — Pretendard에서 … 중심이 기준선 위 0.06em, · 중심이 0.31em이라 0.247em 올림 */
.intro .ln{{display:block}}  /* 줄 단위 블록 — 큰 글씨 폰에서 줄마다 따로 균형 있게 접히도록(br로는 한 줄만 꼬리가 남음) */

/* 형광펜 — GMC 기사 본문처럼 밑줄이 아니라 글자 전체를 감싸는 판. 좌→우로 칠해짐 */
.hl{{background-image:linear-gradient({LIME},{LIME});background-repeat:no-repeat;
 background-position:0 50%;background-size:0% 100%;
 -webkit-box-decoration-break:clone;box-decoration-break:clone;
 transition:background-size .55s cubic-bezier(.16,1,.3,1)}}
.hl:hover,a:hover .hl{{background-size:100% 100%}}
@keyframes drawh1{{from{{background-size:0% 100%}}to{{background-size:100% 100%}}}}
.h1a{{animation:drawh1 .95s cubic-bezier(.65,0,.35,1) .5s forwards;padding:0 .1em;margin:0 -.1em}}
/* 제목 형광펜 — 펜을 긋듯 천천히 출발해 가속했다가 끝에서 멈춘다(ease-in-out). 앞쪽이 확 튀던 ease-out 대신 */

/* 섹션 타이틀 — 5개 섹션이 전부 같은 문법(윗선·제목·설명·우측 슬롯) */
.sec{{padding:46px 0 0}}
.sh{{border-top:1px solid {LINE};padding-top:26px;margin-bottom:22px;
 display:flex;align-items:flex-end;gap:20px}}
.sh .l{{min-width:0}}
.sh .t{{font-size:23px;font-weight:800;letter-spacing:-.02em;line-height:1.15;color:{INK}}}
.sh .d{{margin-top:7px;font-size:13.5px;font-weight:600;letter-spacing:-.02em;color:{MUT}}}
/* 시리즈 섹션 — 영문 라벨 대신 시리즈명을 라임 형광펜으로 크게, 부제는 검정 굵게(형광펜 없음) */
.ser .sh .t{{font-size:34px;font-weight:800;letter-spacing:-.8px;line-height:1.3}}
.ser .sh,.toc .sh{{border-top:0}}  /* 11/27 시리즈·목차 제목 위 구분선 뺌 — 여백으로 충분 */
.toc .sh .t{{font-size:34px;font-weight:800;letter-spacing:-.8px;line-height:1.3}}  /* 11/25 'The contents' 빼고 목차 한눈에 보기만 크게 — 시리즈 제목과 같은 크기 */
.ser .sh .t .hl,.toc .sh .t .hl{{background-size:100% 100%;padding:0 .12em;margin:0 -.12em}}
/* 시리즈 제목은 화면에 들어올 때 한 번 그어진다. hlw는 JS가 붙이므로 JS가 없으면 처음부터 칠해진 상태 */
.ser .sh .t .hl.hlw,.toc .sh .t .hl.hlw{{background-size:0% 100%;transition:background-size .95s cubic-bezier(.65,0,.35,1) .12s}}
.ser .sh .t .hl.hlw.on,.toc .sh .t .hl.hlw.on{{background-size:100% 100%}}
.ser .sh .d{{margin-top:12px;font-size:18px;font-weight:700;letter-spacing:-.02em;color:{INK}}}
.ser .sh .t .kk{{display:block;margin-bottom:12px;font-size:19px;font-weight:800;letter-spacing:-.02em;color:{MUT}}}  /* 연도·주제 한 줄 */
.mbr{{display:none}}  /* 모바일에서만 쉼표 뒤 줄바꿈 */
.sh .r{{margin-left:auto;flex:0 0 auto}}
.badge{{display:inline-block;background:{INK};color:{LIME};font-size:12.5px;font-weight:800;
 letter-spacing:-.02em;padding:7px 13px;border-radius:999px}}

/* 시리즈 — 7편 전부 같은 크기·같은 위계 (4열, 텍스트 위 / 이미지 아래) */
.cards{{display:grid;grid-template-columns:repeat(4,1fr);gap:18px}}
.crow{{display:contents}}
.cards a{{display:flex;flex-direction:column;background:{CARD};border-radius:12px;
 overflow:hidden;box-shadow:0 1px 3px rgba(17,17,17,.06),0 8px 20px rgba(17,17,17,.05);
 transition:box-shadow .2s,transform .2s}}
.cards a:hover{{transform:translateY(-2px);
 box-shadow:0 2px 6px rgba(17,17,17,.08),0 14px 30px rgba(17,17,17,.10)}}
.meta{{padding:20px 20px 18px}}
.tag{{display:inline-flex;align-items:center;gap:6px;background:{INK};color:#fff;
 font-size:12px;font-weight:700;letter-spacing:-.02em;padding:6px 11px;border-radius:999px}}
.tag i{{font-style:normal;font-weight:800;color:{LIME};letter-spacing:0}}
.cards h3{{margin-top:13px;font-size:16.5px;font-weight:700;letter-spacing:-.035em;
 line-height:1.42;color:{INK};word-break:keep-all}}
.ph{{margin-top:auto;aspect-ratio:16/9;overflow:hidden}}

/* 모르면 미장하지 마라 — 8편 카드 4열 (모바일은 백서처럼 2열) */
.mjs{{display:grid;grid-template-columns:repeat(4,1fr);gap:18px}}
.mj{{display:flex;flex-direction:column;border-radius:12px;overflow:hidden;background:{CARD};
 box-shadow:0 1px 3px rgba(17,17,17,.06),0 8px 20px rgba(17,17,17,.05)}}
a.mj{{transition:box-shadow .2s,transform .2s}}
a.mj:hover{{transform:translateY(-2px);
 box-shadow:0 2px 6px rgba(17,17,17,.08),0 14px 30px rgba(17,17,17,.10)}}
/* 읽는 시간 — 시리즈 배지(편당 10분) + 썸네일 라임 칩 */
.bd2{{display:inline-flex;align-items:center;gap:4px;background:transparent;
 color:{INK};box-shadow:inset 0 0 0 1.5px {INK}}}
.bd2 svg{{width:13px;height:13px}}
.mj .ph,.cell .ph{{position:relative}}
.rt{{position:absolute;right:10px;bottom:10px;display:inline-flex;align-items:center;gap:4px;
 background:rgba(255,255,255,.9);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);
 box-shadow:0 1px 3px rgba(0,0,0,.12);color:{INK};font-size:12.5px;font-weight:800;letter-spacing:-.02em;
 line-height:1;padding:5px 10px 5px 8px;border-radius:999px}}  /* 흰 반투명 칩(B안) — 라임은 형광펜에만 */
.rt svg{{width:14px;height:14px}}
.mj h3{{margin-top:13px;font-size:16.5px;font-weight:700;letter-spacing:-.035em;
 line-height:1.42;color:{INK};word-break:keep-all}}

/* 질문형 캐러셀 */

/* 마무리 */
.end{{margin:56px 0 54px;background:{INK};color:#fff;border-radius:14px;padding:40px 36px;
 display:flex;justify-content:space-between;align-items:center;gap:28px}}
.end h4{{font-size:25px;font-weight:800;line-height:1.32;letter-spacing:-.02em}}
.end .ar{{flex:0 0 auto;width:40px;height:40px;fill:none;stroke:{LIME};stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round;transition:transform .25s cubic-bezier(.2,.8,.2,1)}}
.end:hover .ar{{transform:translateX(6px)}}  /* 11/25 박스 안 버튼 없앰 — 박스 전체가 링크 */

/* 푸터 */
/* 11/26 GMC 본 사이트 푸터 문구·구성 그대로 — 회사 정보 두 묶음 + 면책 + 저작권 */
footer{{background:{INK};padding:44px 0 131px}}  /* 아래 48 + 구독 바 83 — 바에 가리지 않게, 푸터 색이 바까지 이어지게 */
.fin{{word-break:keep-all;font-size:14px;line-height:1.75;letter-spacing:-.2px;color:#A9ABB4}}
.fin .co+.co,.fin p{{margin-top:18px}}
.fin .co span{{display:block}}
.fin i{{font-style:normal;display:inline-block;width:1px;height:.8em;margin:0 10px;background:#55575E;vertical-align:-1px}}
.fin a{{color:inherit;text-decoration:none}}
@media(min-width:901px){{.fin .fs{{display:block}}}}  /* PC는 문장마다 줄을 바꿔 '투자에 / 대한'처럼 끊기지 않게 */
.fin small{{display:block;margin-top:22px;font-size:14px;color:#6E7077}}

@media(max-width:900px){{
 .wrap{{padding:0 18px}}
 header .wrap{{height:56px}}
 header .lg img{{height:21px}}
 .lede{{grid-template-columns:1fr;padding:0}}  /* 소개글이 lede 밖으로 나가서 — 제목→소개글 간격은 .intro margin-top(24)만 */
 .lmain{{padding-top:28px}}  /* 11/27 참 묶음↔제목 6→28(「호재인지 위에도 여백」) */
 .vz{{order:-1;height:236px;margin-top:0;transform:translateX(calc(6% + (100vw - 360px)*.07))}}  /* 11/24 참 폭만 .62로 줄고 left%는 그대로라 왼쪽으로 쏠려 보임 → 묶음째 오른쪽으로 */
 .chm{{width:calc(var(--w)*.62)}}
 .chm .cd{{height:calc(var(--cord)*.45 + 6px)}}  /* top:-6px 만큼 보정 — 안 하면 끈이 참에서 6px 뜬다 */
 .chm .pd{{margin-top:calc(var(--cord)*.45)}}
 h1{{font-size:38px;letter-spacing:-.02em;max-width:none;line-height:1.2;
  text-align:center}}
 .intro{{margin-top:48px;max-width:none;line-height:1.7;text-align:center;
  font-size:min(20px,calc(6.54vw - 2.35px))}}
 .intro p+p{{margin-top:28px}}
 .ixw{{grid-template-columns:1fr;row-gap:30px}}
 .sec{{padding:34px 0 0}}
 .sh{{padding-top:20px;margin-bottom:16px;gap:12px;flex-wrap:wrap}}
 .sh .t{{font-size:19px}}
 .sh .d{{margin-top:5px;font-size:12.5px}}
 .ser .sh .t{{font-size:25px}}
 .toc .sh .t{{font-size:25px}}
 .ser .sh .t .kk{{font-size:15px;margin-bottom:8px}}
 .ser .sh .d{{margin-top:9px;font-size:14.5px}}
 /* 편당 10분 배지는 시리즈명과 같은 줄, 오른쪽 끝(PC와 동일) */
 .ser .sh{{display:flex;align-items:flex-end;flex-wrap:nowrap}}
 .ser .sh .l{{flex:0 1 auto}}
 .ser .sh .r{{display:flex;align-items:center;margin:0 0 3px auto;padding-left:6px}}
 .ser .sh .r .bd2{{margin-left:0}}
 .ser .sh .d{{word-break:keep-all}}
 /* 시스템 글자 크기를 키운 폰 — 넘치면 단어 단위로 접고, 배지는 아랫줄로. 가로 스크롤·「마/라」 끊김 방지 */
 h1,.intro p{{white-space:normal;word-break:keep-all;text-wrap:balance}}
 .intro .ln{{text-wrap:balance}} .intro b{{white-space:nowrap}}
 .ser .sh{{flex-wrap:wrap;row-gap:10px}}
 .ser .sh .t{{word-break:keep-all;text-wrap:balance}}
 .mbr{{display:inline}}
 .badge{{font-size:11.5px;padding:6px 11px}}
 .bd2 svg{{width:11px;height:11px}}
 .rt{{right:7px;bottom:7px;font-size:12px;padding:5px 9px 5px 7px;gap:3px}}
 .rt svg{{width:13px;height:13px}}
 /* 모르면 미장하지 마라도 백서처럼 2열 바둑판 */
 .cards,.mjs{{grid-template-columns:repeat(2,1fr);gap:12px}}
 .cards .ph,.mj .ph{{aspect-ratio:4/3}}
 .meta{{padding:15px 14px 13px}}
 .tag{{font-size:11px;padding:5px 9px;gap:5px}}
 /* 2줄 전제로 시원하게. keep-all로 단어 중간 끊김만 막는다 */
 .cards h3,.mj h3{{margin-top:10px;font-size:16px;line-height:1.4;letter-spacing:-.04em;
  word-break:keep-all}}

 .end{{padding:26px 22px;gap:16px}}
 .end h4{{font-size:19px}}.end .ar{{width:30px;height:30px}}
 footer{{padding:32px 0 106px}}
 .fin,.fin small{{font-size:12.5px}}
}}

/* 11/25 섹션 사이 숨 쉴 여백(다닥다닥, 스크롤 길어져도 됨) */
.sec{{padding-top:112px}}
.sh{{padding-top:32px;margin-bottom:28px}}
.end{{margin:112px 0 96px}}
@media(max-width:900px){{
 .sec{{padding-top:72px}}
 .sh{{padding-top:24px;margin-bottom:20px}}
 .end{{margin:72px 0 64px}}}}
/* 11/26 구독 바 — 더중앙플러스 뱅크시 페이지 하단 고정 바 문법(검정 바, 왼쪽 한 줄+제목, 오른쪽 알약 버튼, 800 폭). 페이지 내내 따라다님. 입력 중엔 키보드에 안 걸리게 숨김 */
.mjb{{position:fixed;left:0;right:0;bottom:0;z-index:60;background:{INK};padding-bottom:env(safe-area-inset-bottom);
 transition:transform .32s cubic-bezier(.16,1,.3,1)}}
.mjb.off{{transform:translateY(110%)}}
.mjb .in{{max-width:1180px;margin:0 auto;padding:16px 24px;display:flex;align-items:center;justify-content:space-between;gap:16px}}  /* 11/26 양 끝을 상단바(.wrap 1180·24/18)와 맞춤 */
.mjb .d{{display:block;font-size:14px;font-weight:500;line-height:1.5;letter-spacing:-.3px;color:{LIME}}}
.mjb strong{{display:block;font-size:20px;font-weight:700;line-height:1.5;letter-spacing:-.4px;color:#fff}}
.mjb a{{flex:none;background:{LIME};color:{INK};font-size:16px;font-weight:700;letter-spacing:-.3px;padding:10px 28px;border-radius:70px;text-decoration:none}}
@media(max-width:900px){{.mjb .in{{padding:12px 18px}} .mjb .d{{font-size:13px}} .mjb strong{{font-size:16px}} .mjb a{{font-size:15px;padding:10px 20px}}}}
@media(max-width:379px){{.end h4{{font-size:min(19px,calc((100vw - 140px) / 12))}}}}  /* 11/29 '하루 세 번, 미국 시장 무료 브리핑' — 360폭 폰에서도 한 줄(문구) */
@media(max-width:374px){{.mjb .in{{gap:10px;padding:12px 18px}} .mjb strong{{font-size:15px}} .mjb a{{font-size:14px;padding:10px 14px}}}}  /* 360폭 폰에서도 제목 한 줄 */
@media(min-width:901px){{.intro .ln.j{{display:inline}}}}  /* 11/29 PC는 'Global Money Club만의 2주 완성 학습지로…' 한 줄, 폰은 두 줄 유지 */
@media(min-width:901px){{.intro{{text-align:left;margin:40px 0 0;max-width:none;font-size:20px}} .intro p+p{{margin-top:24px}}}}  /* 11/26 소개글을 제목 밑 왼쪽 칸으로(운영본 배치) — 제목·소개글 한 기둥, 참 묶음은 오른쪽(「배치 다시 잡아봐」) */
.hx{{margin:0}} .hx img{{display:block;width:100%;height:auto;border-radius:16px}}
@media(min-width:901px){{.lede{{grid-template-columns:1fr;padding:80px 0 56px}} .lmain{{display:grid;grid-template-columns:480px 1fr;grid-template-rows:auto 1fr;column-gap:48px;align-items:start;padding-top:0}} .lmain .hh{{grid-column:1;grid-row:1}} .lmain .intro{{grid-column:1;grid-row:2;margin-top:32px}} .hx{{grid-column:2;grid-row:1/3;margin-top:4px}}}}  /* 11/27 헤더↔제목 40→80, 사진 551→604px로 키우고 위쪽 빈 배경을 잘라 사진 윗선 = 제목 글자 윗선 */
@media(min-width:901px){{.lmain{{column-gap:32px}} .hx{{margin-right:calc(-1 * clamp(0px, (100vw - 1132px) / 2 - 18px, 56px))}}}}  /* 11/29 모주마팩 사진 604→676px(넓은 화면) — 사진이 작아 글이 더 많아 보였다. 글 칸 480은 그대로, 사이 48→32, 오른쪽 바깥 여백으로 최대 56px 넘침(1280폭에서 화면 끝까지 18px 남김). 사진 아래선 = 소개글 아래선(1440·1920) */
@media(max-width:900px){{.hx{{margin:28px 0 0}} .lmain .intro{{margin-top:32px}}}}  /* 폰은 제목→사진→소개글 */
@media(max-width:900px){{.lmain{{padding-top:60px}}}}  /* 11/27 헤더↔제목 40→60(「넉넉히」) */
/* 11/27 지운 결심 4줄 — 위에서부터 한 줄씩 줄이 그어진다(레퍼런스: 해마다 지운 '주식 공부한다') */
.sx{{display:flex;flex-direction:column;align-items:flex-start;gap:2px;margin:0 0 20px}}
.sx s{{position:relative;display:block;font-weight:600;color:#9A9CA3;text-decoration:none;letter-spacing:-.4px;line-height:1.3;font-size:calc(17px + var(--i)*2.5px);opacity:calc(.6 + var(--i)*.13);white-space:nowrap}}
.sx s::after{{content:"";position:absolute;left:-2px;right:-2px;top:54%;height:2px;background:currentColor;transform:scaleX(0);transform-origin:left center;animation:sxk .4s cubic-bezier(.65,0,.35,1) forwards;animation-delay:calc(.01s + var(--i)*.34s)}}
.hh h1{{animation:none;opacity:1;transform:none}} .hh .h1a{{animation-delay:1.46s;background-size:0 0}}  /* 11/28 칠해지기 전 0% 판이 1px 라임 선으로 비쳐서 대기 중엔 0 0 */  /* 11/28 제목은 처음부터 떠 있고, 형광펜만 마지막 취소선이 끝난 직후(1.43s→1.46s) 그어진다(「나중에 나오니 이상」) */  /* 11/27 2023 줄 삭제로 3줄(--i:1~3, 크기 유지) — 첫 줄 .35s 시작, 타이밍 .34s씩 당김 */  /* 11/27 제목은 4줄이 다 지워진 뒤 떠오르고(1.8s) 이어서 형광펜(2.3s) — 미리 보이면 김빠진다 */  /* 11/27 마지막 줄이 다 그어진 뒤(1.77s) 형광펜이 칠해진다 — 줄 긋기는 .32/.28→.4/.34s로 조금 느리게 */
@keyframes sxk{{to{{transform:scaleX(1)}}}}
@media(prefers-reduced-motion:reduce){{.sx s::after{{animation:none;transform:none}}}}
@media(max-width:900px){{.sx{{align-items:center;margin-bottom:14px}} .sx s{{font-size:calc(14px + var(--i)*2px)}}}}
@media(min-width:901px){{.lede{{padding:72px 0 64px}} .lmain{{display:flex;flex-direction:column;align-items:center;text-align:center}} .lmain .hh{{order:1;display:flex;flex-direction:column;align-items:center}} .sx{{align-items:center;margin-bottom:24px}} .sx s{{font-size:calc(18px + var(--i)*3px)}} .hh h1{{font-size:min(72px,5vw);line-height:1.22;letter-spacing:-.02em}} .lmain .intro{{order:2;margin:32px 0 0;text-align:center;font-size:22px;line-height:1.65}} .intro p+p{{margin-top:16px}} .lmain .hx{{order:3;margin:72px 0 0;width:min(900px,100%)}} .lmain .hx img{{border-radius:0;-webkit-mask-image:radial-gradient(ellipse 72% 72% at 50% 50%,#000 70%,transparent 100%);mask-image:radial-gradient(ellipse 72% 72% at 50% 50%,#000 70%,transparent 100%)}}}}  /* 11/29 PC 히어로 A안 포스터형: 취소선·제목·소개 두 줄을 가운데에 쌓고 굿즈 사진은 아래로. 취소선은 줄마다 크기 다르게(21·24·27px), 소개글↔사진 사이 72px. 소개 두 문단 모두 PC에서도 두 줄씩(한 호흡에 길다), 문단 사이 16px. 모바일 둘째 문단은 폭이 모자라 세 줄 유지. 제목 96→72px('PC에서 너무 크다'). 사진 배경이 바탕보다 밝아 네모가 비쳐서 가장자리를 흐리게. 폰은 그대로 */
{OFFER_CSS}</style><body>

<header><div class=wrap><a class=lg href="https://www.joongang.co.kr/gmc" target=_blank><img src="/img/gmc_logo_white.png" alt="Global Money Club"></a></div></header>

<div class=wrap>
<div class=lede><div class=lmain>
<h1>미국 주식 투자자라면<br><span class="hl h1a">여기부터 시작하세요</span></h1>
<figure class=hx><picture><source media="(min-width:901px)" srcset="/img/pack/hero_c1_pc.webp?v=p4" width=1095 height=718><img src="/img/pack/hero_c1.webp?v=p4" width=1200 height=896 alt="모주마팩 — 2주 완성 학습지와 굿즈"></picture></figure>
<div class=intro>
<p><span class=ln>미국 주식은 샀는데, 공부는 회피 중이라면</span>
<span class=ln><b>이제 하루 한 장이면 됩니다</b></span></p>
<p><span class=ln>블룸버그 × 중앙일보가 만든 투자 미디어</span>
<span class="ln j">Global Money Club만의</span>
<span class="ln j">2주 완성 학습지로 시작해보세요</span></p>
</div>
</div>
</div>


{OFFER_HTML}
{GD_HTML}
{'' if OFFER else CONFESS_SLOT}

<div class="sec ser">{sechead('<span class=kk>2026 실전 투자 상식</span><span class=hl>모르면 미장하지 마라</span>',
                        '',
                        f'<span class="badge bd2">{CLK}편당 10분</span>')}
<div class=mjs>{mojuma()}</div></div>
{CONFESS_SLOT if OFFER else ''}

<div class="sec ser">{sechead('<span class=kk>2025 경제지표 기초백서</span><span class=hl>모르면 주식하지 마라</span>',
                        '',
                        f'<span class="badge bd2">{CLK}편당 {round(sum(READ_MIN.values()) / len(READ_MIN))}분</span>')}
<div class=cards>
<div class=crow>{grid(['01', '02', '03'])}</div>
<div class=crow>{grid(['04', '05', '06', '07'])}</div>
</div></div>

<div class="sec toc">{sechead('<span class=hl>한눈에 보는 목차</span>')}
<div class=ixw>
<div class=ixg><div class=ixh><span class=ixk>2025 경제지표 기초백서</span> [모르면 주식하지 마라]</div>
<div class=idx>{index()}</div></div>
<div class=ixg><div class=ixh><span class=ixk>2026 실전 투자 상식</span> [모르면 미장하지 마라]</div>
<div class=idx>{nextlist()}</div></div>
</div></div>

<a class=end href="https://www.joongang.co.kr/gmc/briefing" target=_blank><h4>하루 세 번, 미국 시장 무료 브리핑</h4><svg class=ar viewBox="0 0 24 24" aria-hidden=true><path d="M5 12h14M13 6l6 6-6 6"/></svg></a>
</div>

{SB_HTML}
<div class=mjb id=mjb><div class=in><div><span class=d>선착순 500팩 한정</span><strong>구독하면 학습지가 집으로</strong></div><a class="sb go" href="{BUY}" target=_blank rel=noopener>무료로 시작하기</a></div></div>
<script>
(function(){{var b=document.getElementById('mjb');
 document.addEventListener('focusin',function(e){{if(/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))b.classList.add('off');}});
 document.addEventListener('focusout',function(){{b.classList.remove('off');}});}})();
</script>
<footer><div class=wrap><div class=fin>
<div class=co><span>주소 : 서울특별시 마포구 상암산로 48-6 (우) 03909</span>
<span>전화 : <a href="tel:+82-2-751-5115">02-751-5115</a><i></i>등록번호 : 서울 아 01013</span>
<span>등록일자 : 2009.11.2<i></i>발행인·편집인 : 박장희</span></div>
<div class=co><span>사업자명 : 중앙일보㈜</span>
<span>사업자등록번호 : 110-81-00999<i></i>대표자명 : 박장희</span>
<span>통신판매업신고번호 : 2020-서울마포-3802</span></div>
<p>Global Money Club에서 제공하는 콘텐츠는 고객의 투자 판단을 위한 참고자료일 뿐이며, 투자권유 또는 특정 종목 추천을 목적으로 작성된 것이 아닙니다.<span class=fs> </span>투자에 대한 최종 판단과 책임은 투자자 본인에게 있으며, Global Money Club은 해당 콘텐츠를 활용한 투자 결과에 대해 법적 책임을 지지 않습니다.</p>
<p>Global Money Club의 모든 콘텐츠(기사)는 저작권법의 보호를 받은바, 무단 전재, 복사, 배포 등을 금합니다.</p>
<small>Copyright by JoongAng Ilbo Co., Ltd. All Rights Reserved</small>
</div></div></footer>
<script>
// 참 호버: 재생 속도만 1→1.82배로 0.4초에 걸쳐 올렸다 내린다. updatePlaybackRate는 현재 위치를 유지해 끊김이 없다
(function(){{
 var vz=document.querySelector('.vz');if(!vz||!vz.getAnimations)return;
 var FAST=1/0.55,RAMP=400,raf=0;
 function ramp(to){{
  var an=[].concat.apply([],[].slice.call(vz.querySelectorAll('.chm')).map(function(c){{return c.getAnimations();}}));
  if(!an.length)return;var from=an[0].playbackRate,t0=performance.now();cancelAnimationFrame(raf);
  (function step(now){{var k=Math.min(1,(now-t0)/RAMP),e=k*(2-k),r=from+(to-from)*e;
   an.forEach(function(a){{a.updatePlaybackRate(r);}});if(k<1)raf=requestAnimationFrame(step);}})(t0);
 }}
 vz.addEventListener('mouseenter',function(){{ramp(FAST);}});
 vz.addEventListener('mouseleave',function(){{ramp(1);}});
}})();
</script>
<script>
// 시리즈·목차 제목 형광펜: 제목이 화면 아래 15% 선을 넘어 들어오면 한 번 긋는다
(function(){{
 var hs=document.querySelectorAll('.ser .sh .t .hl,.toc .sh .t .hl');
 if(!hs.length||!('IntersectionObserver' in window))return;
 var io=new IntersectionObserver(function(es){{es.forEach(function(e){{
  if(e.isIntersecting){{e.target.classList.add('on');io.unobserve(e.target);}}}});}},
  {{rootMargin:'0px 0px -15% 0px',threshold:.6}});
 hs.forEach(function(h){{h.classList.add('hlw');io.observe(h);}});
}})();
</script>
<script>
// 리플렛 QR 등 UTM 달고 들어온 방문 — GMC로 나가는 링크에 utm_*를 그대로 이어 붙인다(10/14).
// 이 랜딩엔 GA 태그가 없어 여기서 끊기면 GA4에 캠페인이 안 남는다
(function(){{
 var u=Array.from(new URLSearchParams(location.search)).filter(function(p){{return p[0].indexOf('utm_')===0;}});
 if(!u.length)return;
 [].slice.call(document.querySelectorAll('a[href^="https://www.joongang.co.kr"]')).forEach(function(a){{
  var url=new URL(a.href);u.forEach(function(p){{url.searchParams.set(p[0],p[1]);}});a.href=url.toString();
 }});
}})();
</script>
"""

if OFFER:
    import shutil
    PV = os.path.join(BASE, 'offer_preview')
    shutil.rmtree(PV, ignore_errors=True)
    shutil.copytree(OUT, PV)
    seo.write_static(PV, DESC, SEO_ITEMS)
    # 미리보기는 검색에 잡히면 안 된다
    open(os.path.join(PV, 'robots.txt'), 'w').write('User-agent: *\nDisallow: /\n')
    open(os.path.join(PV, 'index.html'), 'w').write(
        HTML.replace('<meta charset=utf-8>', '<meta charset=utf-8>\n<meta name=robots content=noindex>', 1))
    print('wrote', PV)
else:
    for p in [os.path.join(BASE, 'landing.html'), os.path.join(OUT, 'index.html')]:
        open(p, 'w').write(HTML)
        print('wrote', p)
    seo.write_static(OUT, DESC, SEO_ITEMS)
