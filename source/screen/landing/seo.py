"""모주마 랜딩 검색 최적화 조각 — landing.py가 불러 쓴다 (2026-10-22, fire-your-seo-agency 진단 후).

- head_tags(): canonical + JSON-LD(화면에 실제로 보이는 시리즈 목록만 담는다)
- write_static(out): robots.txt · sitemap.xml · llms.txt · 404.html · _headers
  (이 파일들이 없으면 Pages가 모든 경로에 index.html을 200으로 돌려줘 검색엔진이 '가짜 페이지'로 본다)
"""
import datetime
import json
import os

SITE = 'https://mojuma.globalmoneyclub.co.kr/'
NAME = '모르면 미국 주식하지 마라'
PUBLISHER = {
    '@type': 'Organization',
    'name': 'Global Money Club',
    'url': 'https://www.joongang.co.kr/gmc',
    'parentOrganization': {'@type': 'NewsMediaOrganization', 'name': '중앙일보',
                           'url': 'https://www.joongang.co.kr'},
}


def series_items(mojuma, data, circled, art):
    """(제목, 기사 URL) — 화면 표기와 같은 이름. 기사 id 없는 편은 뺀다."""
    items = []
    for no, tag, hook, _, aid in mojuma:
        if aid:
            items.append((f'모르면 미장하지 마라 {circled.get(no, "")}{tag}: {hook.replace(chr(160), " ")}', art + aid))
    for s in data:
        items.append((f'모르면 주식하지 마라 {circled[s["no"]]}{s["ko"]}지표 편', art + s['id']))
    return items


def head_tags(description, items):
    ld = {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        'name': NAME,
        'description': description,
        'url': SITE,
        'inLanguage': 'ko',
        'publisher': PUBLISHER,
        'mainEntity': {
            '@type': 'ItemList',
            'itemListElement': [
                {'@type': 'ListItem', 'position': i, 'name': name, 'url': url}
                for i, (name, url) in enumerate(items, 1)
            ],
        },
    }
    body = json.dumps(ld, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')
    return (f'<link rel=canonical href="{SITE}">\n'
            f'<script type="application/ld+json">{body}</script>')


def _llms(description, items):
    lines = [f'# {NAME}', '', f'> {description}', '',
             '중앙일보 x 블룸버그 투자 정보 플랫폼 Global Money Club(GMC)의 미국 주식 입문 시리즈 모음 페이지입니다.',
             '', '## 시리즈', '']
    lines += [f'- [{name}]({url})' for name, url in items]
    lines += ['']
    return '\n'.join(lines)


_404 = """<!doctype html><html lang=ko><meta charset=utf-8>
<meta name=viewport content="width=device-width,initial-scale=1">
<meta name=robots content=noindex>
<title>페이지를 찾을 수 없어요 | Global Money Club</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#EBEDEC;color:#111;
font-family:Pretendard,-apple-system,"Apple SD Gothic Neo",system-ui,sans-serif;letter-spacing:-.02em;text-align:center}
p{margin:0 0 20px;font-size:17px}a{display:inline-block;padding:12px 22px;background:#111;color:#fff;text-decoration:none;font-weight:700}</style>
<main><p>찾는 페이지가 없어요.</p><a href="/">모르면 미국 주식하지 마라 홈으로</a></main>"""

# pages.dev 주소(운영·브랜치 미리보기)는 검색에서 빼고 커스텀 도메인 한 곳만 남긴다
_HEADERS = """https://:project.pages.dev/*
  X-Robots-Tag: noindex

https://:version.:project.pages.dev/*
  X-Robots-Tag: noindex
"""


def write_static(out, description, items):
    today = datetime.date.today().isoformat()
    files = {
        'robots.txt': f'User-agent: *\nAllow: /\n\nSitemap: {SITE}sitemap.xml\n',
        'sitemap.xml': ('<?xml version="1.0" encoding="UTF-8"?>\n'
                        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'
                        f'<url><loc>{SITE}</loc><lastmod>{today}</lastmod></url></urlset>\n'),
        'llms.txt': _llms(description, items),
        '404.html': _404,
        '_headers': _HEADERS,
    }
    for name, text in files.items():
        with open(os.path.join(out, name), 'w') as f:
            f.write(text)
        print('wrote', os.path.join(out, name))
