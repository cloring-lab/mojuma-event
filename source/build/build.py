"""모주마 운영 배포 폴더(deploy/)를 만든다 — 회피자의 고백 버전.

landing.py 산출물(screen/landing/public)은 건드리지 않는다. 그 사본의 고백 코너 자리(<!--CONFESS-->)에
고백 띠(screen/confess/band.html)를 끼우고, 고백 API(server/confess-api)를 함께 담는다.

    python3 screen/landing/landing.py   # 랜딩 본문을 고쳤을 때만
    python3 build/build.py
    cd dist && npx --yes wrangler@latest pages deploy --project-name gmc-mojuma --branch main

10/23부터 이게 운영 배포다.
"""
from __future__ import annotations

import re
import shutil
import sys
import time
from pathlib import Path


# 저장소 이관(11/18): 경로는 전부 저장소 루트 기준
ROOT = Path(__file__).resolve().parents[1]
SITE_PUBLIC = ROOT / "screen" / "landing" / "public"
CONFESS_STATIC = ROOT / "screen" / "confess"
CONFESS_FUNCTIONS = ROOT / "server" / "confess-api"
DEPLOY = ROOT / "dist"
SHOW_TOPBAR = False
HERO_FROM = '<h1>미국 주식 투자자라면<br><span class="hl h1a">여기부터 시작하세요</span></h1>'
# 11/26 — 글자 카드 제목은 원복, 카드는 소개글 속 시리즈 이름으로 옮김
HERO_TO = '<div class=hh><div class=sx aria-hidden=true><s style="--i:1">2024년엔 주식 공부한다</s><s style="--i:2">2025년엔 주식 공부한다</s><s style="--i:3">2026년엔 주식 공부한다</s></div><h1>2027년엔 진짜<br><span class="hl h1a">2주 만에 끝낸다</span></h1></div>'  # 11/27 — 해마다 지운 결심 3줄(모션, 2023 줄은 11/27 삭제) + 2027년엔 진짜 / 2주 만에 끝낸다(11/28, 지운 결심들과 같은 다짐 말투)
CONFESS_SLOT = "<!--CONFESS-->"   # landing.py가 남겨 둔 고백 띠 자리

WRANGLER_TOML = """# 자동 생성(build/build.py) — 여기서 고치지 말 것
# gmc-mojuma 운영(회피자의 고백). 고백은 D1의 confess_* 표에 쌓인다
name = "gmc-mojuma"
compatibility_date = "2024-09-23"
pages_build_output_dir = "public"

[ai]
binding = "AI"

[[d1_databases]]
binding = "DB"
database_name = "mojuma-confess"   # 배포하는 쪽 D1 이름으로
database_id = "<D1 데이터베이스 ID>"
"""


def build_public(version: str) -> None:
    public = DEPLOY / "public"
    shutil.copytree(SITE_PUBLIC, public)
    index = public / "index.html"
    html = index.read_text(encoding="utf-8")
    band = (CONFESS_STATIC / "band.html").read_text(encoding="utf-8").replace("__V__", version)
    # 11/24 이벤트 판 — EVENT 1(회색 판, 안에 고백 코너) / EVENT 2(라임 판, 모주마팩) / 기간·유의사항
    events = (CONFESS_STATIC / "events.html").read_text(encoding="utf-8")
    if events.count("<!--CONFESS_BAND-->") != 1:
        sys.exit("events.html에 고백 코너 자리(<!--CONFESS_BAND-->)가 없어요")
    band = events.replace("<!--CONFESS_BAND-->", band, 1)
    if html.count(CONFESS_SLOT) != 1:
        sys.exit("고백 띠 자리(<!--CONFESS-->)를 찾지 못했어요 — landing.py 구조가 바뀌었는지 확인할 것")
    new_html = html.replace(CONFESS_SLOT, band, 1)
    # 첫 화면 제목(10/16) — 고백 코너 컨셉에 맞춰 프리뷰에서만 바꾼다. 정식 페이지는 landing.py 그대로
    if new_html.count(HERO_FROM) != 1:
        sys.exit("첫 화면 제목(미국 주식 투자자라면 / 여기부터 시작하세요)을 찾지 못했어요 — landing.py 문구가 바뀌었는지 확인할 것")
    new_html = new_html.replace(HERO_FROM, HERO_TO, 1)
    # 11/27 제목을 바꿨는데 hero_h1_xb.woff2(제목 글자만 뽑은 조각)에 새 글자가 없으면 폰에서 그 글자만
    # 시스템 글꼴로 얇게 그렸다 굵어진다('공' 빠짐). 빠진 글자가 있으면 배포 전에 멈춘다
    from fontTools.ttLib import TTFont
    import base64, io
    m = re.search(r"PretendardH1;[^}]*base64,([A-Za-z0-9+/=]+)", new_html)  # 페이지에 실제로 박힌 조각을 본다
    if not m:
        sys.exit("페이지에서 제목 글꼴(PretendardH1)을 찾지 못했어요")
    cmap = TTFont(io.BytesIO(base64.b64decode(m.group(1)))).getBestCmap()
    missing = sorted({c for c in re.sub(r"<[^>]+>", "", HERO_TO) if not c.isspace() and ord(c) not in cmap})
    if missing:
        sys.exit(f"제목 글꼴 조각에 없는 글자: {''.join(missing)} — screen/landing/hero_h1_xb.woff2를 pyftsubset으로 다시 뽑고 landing.py부터 다시 돌릴 것")
    # 첫 화면 라임 이벤트 띠(topbar.html)는 10/18 '라임 너무 시강, 일단 지워놓자'로 뺌. 되살리면 SHOW_TOPBAR = True
    if SHOW_TOPBAR:
        topbar = (CONFESS_STATIC / "topbar.html").read_text(encoding="utf-8")
        if new_html.count("<header>") != 1:
            sys.exit("<header>를 찾지 못했어요 — 첫 화면 이벤트 띠를 넣을 자리가 없어요")
        new_html = new_html.replace("<header>", topbar + "<header>", 1)
    index.write_text(new_html, encoding="utf-8")
    shutil.copy2(CONFESS_STATIC / "confess.js", public / "confess.js")
    shutil.copy2(CONFESS_STATIC / "entry.js", public / "entry.js")
    shutil.copy2(CONFESS_STATIC / "admin.html", public / "admin.html")   # 숨김 글 관리(11/19) — /admin


def build_functions() -> None:
    functions = DEPLOY / "functions"
    shutil.copytree(CONFESS_FUNCTIONS, functions)


def main() -> None:
    # 로컬 테스트용 D1(.state)은 남기고 배포물만 새로 만든다
    DEPLOY.mkdir(exist_ok=True)
    for name in ("public", "functions"):
        shutil.rmtree(DEPLOY / name, ignore_errors=True)
    version = str(int(time.time()))
    build_public(version)
    build_functions()
    (DEPLOY / "wrangler.toml").write_text(WRANGLER_TOML, encoding="utf-8")
    print(f"built {DEPLOY} (confess.js?v={version})")


if __name__ == "__main__":
    main()
