# gmc-mojuma — 「모르면 미국주식하지 마라」 + 회피자의 고백

Cloudflare Pages 프로젝트 `gmc-mojuma`의 원본 소스. **화면 / 서버 / DB**로 나눠 둠.

## 분류

### 화면 — 정적 파일 (`screen/`)

| 경로 | 무엇 |
|---|---|
| `screen/landing/landing.py` | 랜딩 본문 생성기 → `public/index.html`을 만든다 |
| `screen/landing/data.json` | 시리즈 기사 목록(제목·링크·사진) |
| `screen/landing/seo.py` | canonical·구조화 데이터·robots·sitemap·llms.txt·404 |
| `screen/landing/public/` | landing.py 산출물 + 이미지·아이콘·og |
| `screen/confess/band.html` | 고백 코너 띠(화면 틀) — 빌드 때 랜딩의 `<!--CONFESS-->` 자리에 끼워진다 |
| `screen/confess/confess.js` | 고백 코너 화면 동작(목록·쓰기·공감·신고 버튼) — `/api/confess`를 부른다 |
| `screen/confess/entry.js` | 응모 입구 |
| `screen/confess/topbar.html` | 첫 화면 이벤트 띠(현재 꺼 둠) |
| `screen/confess/admin.html` | 숨김 글 관리 화면(`/admin`) — 신고로 숨겨진 글을 되살리거나 삭제 |

### 서버 (`server/`)
Cloudflare Pages Functions.

| 경로 | 무엇 |
|---|---|
| `server/confess-api/api/confess/index.js` | 고백 쓰기·목록 |
| `server/confess-api/api/confess/amen.js` | 「나도 그랬어」 공감 |
| `server/confess-api/api/confess/report.js` | 신고(3회면 자동 숨김) |
| `server/confess-api/api/confess/admin.js` | 숨김 글 목록·되살리기·삭제(관리자 열쇠 필요) |
| `server/confess-api/api/confess/delete.js` | 내 글 지우기(같은 기기에서 쓴 글만) |
| `server/confess-api/_lib/moderation.js` | 1·2단계 검사(길이·도배·금지어) |
| `server/confess-api/_lib/ai_review.js` | 3단계 AI 검사(Cloudflare Workers AI) |
| `server/confess-api/_lib/vote.js`, `confess.js` | 공감 집계·공용 함수 |
| `server/confess-api/_lib/alert.js` | 신고·AI 차단 알림(슬랙) |
| `server/test/` | 검사 규칙·AI 검사·글 주인 표식·관리자 열쇠 테스트 — `python3 build/build.py && node --test server/test/*.mjs` |

### DB (`db/`)
D1(SQLite) `confess_*` 표.

| 경로 | 무엇 |
|---|---|
| `db/migrate_20261014_confess.sql` | 고백·공감·신고 표 |
| `db/migrate_20261015_confess_top_alltime.sql` | 전체 기간 공범순 |
| `db/migrate_20261023_confess_vote_ip.sql` | 공감 중복 방지(IP) |
| `db/migrate_20261119_confess_ai_calls.sql` | AI 검사 호출 기록(시도 횟수 제한) |

### 문서·빌드
| 경로 | 무엇 |
|---|---|
| `docs/RULES.md` | 고백 운영 규칙(금지어·AI 검사·횟수 제한, 입력 예시) |
| `build/build.py` | 화면 + 서버를 합쳐 배포 폴더 `dist/`를 만든다 |

## 서버가 필요로 하는 것 (코드에 없음)

| 이름 | 무엇 | 회사로 옮길 때 |
|---|---|---|
| `DB` | D1 — 스키마 `db/*.sql` | 회사 DB로 대체 |
| `AI` | Workers AI(3단계 검사) | 회사 AI로 대체하거나 금지어 필터만 유지 |
| `HASH_SECRET` | IP·기기 표식 HMAC 비밀키(도배 제한·내 글 지우기). 없으면 글쓰기·공감 실패 | 아무 긴 임의 문자열 |
| `SLACK_BOT_TOKEN` | 신고·AI 차단 알림(슬랙) | 알림 받을 채널로 교체 |
| `ADMIN_KEY` | 숨김 글 관리 열쇠. 없으면 `/admin`이 닫힘 | 새로 발급 |

## 배포

```
python3 screen/landing/landing.py   # data.json·landing.py를 고쳤을 때
python3 build/build.py              # dist/ 생성
cd dist && npx --yes wrangler@latest pages deploy --project-name gmc-mojuma --branch main
```
