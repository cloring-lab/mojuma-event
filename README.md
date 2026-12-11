# 모주마 이벤트 페이지 전달본

운영 주소: https://mojuma.globalmoneyclub.co.kr/event/
피그마: https://www.figma.com/design/cmRtYWcIEgHpDLTsNQFPSg/?node-id=2174-3980

| 폴더 | 무엇 |
|---|---|
| `site/` | 운영 중인 정적 파일(12/11 기준). `site/event/index.html`에 CSS·스크립트 포함 |
| `functions/` | 서버 코드(Cloudflare Pages Functions) — 고백 API `/api/confess/*` |
| `source/` | 원본 소스(화면·서버·DB·빌드). 서버·DB는 최신, 화면(`screen/`)은 12/2 기준 — 이후 화면 수정은 `site/event/index.html`에만 반영 |
| `design/` | 전체 화면 캡처(모바일 390·PC 1440, 2배)와 숨은 상태 캡처(12/11 기준) |
| `docs/` | 화면 명세(`SPEC.md`), 문구 전체(`COPY.md`)(12/11 기준) |

## 바로 띄워 보기

```bash
# 정적 화면만(고백 코너 API는 안 붙음)
npx serve site        # → http://localhost:3000/event/

# API까지(Cloudflare 계정·D1 필요)
npx wrangler pages dev site --d1 DB=<D1 이름>
```

경로는 `/event/` 절대경로. 다른 경로에 올리면 `index.html`·`confess.js`·`entry.js`의 접두어를 바꿔야 함.

## 서버가 필요로 하는 것(코드에 없음)

| 이름 | 무엇 | 회사로 옮길 때 |
|---|---|---|
| `DB` | D1(SQLite) — `confess_*` 표. 스키마 `source/db/*.sql` | 회사 DB로 대체 |
| `AI` | Workers AI — 고백 3단계 검수 | 회사 AI로 대체하거나 금지어 필터만 유지 |
| `HASH_SECRET` | 접속 IP·기기 쿠키를 HMAC으로 바꿔 저장하는 비밀키(도배 제한·내 글 지우기). 없으면 글쓰기·공감이 실패함 | 아무 긴 임의 문자열 |
| `SLACK_BOT_TOKEN` | 신고·AI 차단 알림을 슬랙으로 보냄(채널 ID는 `functions/_lib/alert.js`) | 알림 받을 채널로 교체 |
| `ADMIN_KEY` | 숨김 글 관리 화면(`/event/admin.html`) 열쇠 | 새로 발급 |

비밀값·D1 ID는 저장소에 없음. 고백 검수 규칙은 `source/docs/RULES.md`.

## 외부 연결

- 구독 버튼 → `https://www.joongang.co.kr/gmc/purchase/main` (방문 주소에 `utm_*`가 있으면 GMC로 나가는 링크에 그대로 이어 붙임)
- 기사 카드 → `joongang.co.kr/gmc/article/…` 14편
- 카카오 채널 친구 추가 → `pf.kakao.com/_xeVxgFX/friend`
- EVENT 1 응모 → 구글 폼 iframe(`site/event/entry.js` 안 주소). 방금 쓴 고백을 폼에 미리 채움
- 기존 구독자 응모 창 → 주소 검색은 다음(카카오) 우편번호 서비스. **저장 미연결**(화면만)
