-- 모주마 「회피자의 고백」 고백 표(10/14)
-- site: prod(운영 주소) | preview(프리뷰 배포·로컬) — 테스트 글이 운영 화면에 섞이지 않게
CREATE TABLE IF NOT EXISTS confess_posts (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  site       TEXT    NOT NULL,
  day        TEXT    NOT NULL,             -- KST 날짜(YYYY-MM-DD) — 공범순·오늘 개수
  created_at INTEGER NOT NULL,             -- unix 초
  body       TEXT    NOT NULL,
  author     TEXT    NOT NULL,             -- 접속 IP의 HMAC 앞 16자 — 도배 제한용, 원래 IP는 저장 안 함
  amen       INTEGER NOT NULL DEFAULT 0,   -- 나도 그랬어
  reports    INTEGER NOT NULL DEFAULT 0,
  hidden     INTEGER NOT NULL DEFAULT 0    -- 신고 3회면 1
);
CREATE INDEX IF NOT EXISTS confess_live   ON confess_posts (site, hidden, id);
CREATE INDEX IF NOT EXISTS confess_top    ON confess_posts (site, day, hidden, amen);
CREATE INDEX IF NOT EXISTS confess_author ON confess_posts (author, created_at);

-- 한 기기가 같은 글에 「나도 그랬어」·신고를 한 번씩만
CREATE TABLE IF NOT EXISTS confess_votes (
  post_id INTEGER NOT NULL,
  voter   TEXT    NOT NULL,               -- 기기 쿠키(gmc_dev) 값
  kind    TEXT    NOT NULL,               -- amen | report
  PRIMARY KEY (post_id, voter, kind)
);

-- 10/14 추가: 자동 닉네임(예: 파란맛전문가572). 기기 쿠키에서 뽑아 글마다 박제 — 나중에 풀이 바뀌어도 옛 글 이름은 그대로
ALTER TABLE confess_posts ADD COLUMN nick TEXT;
