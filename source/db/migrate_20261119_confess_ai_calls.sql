-- 2026-11-19 AI 검사 호출 기록 — AI에 막힌 글은 confess_posts에 안 남아 도배 제한에 안 걸리던 구멍을 막는다.
-- 한 사람(IP HMAC 16자, author와 같은 방식)이 5초에 한 번·시간당 10번까지만 AI를 부른다(api/confess/index.js).
-- 하루 지난 줄은 글이 올라갈 때 뒤에서 지운다
CREATE TABLE IF NOT EXISTS confess_ai_calls (
  author     TEXT    NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS confess_ai_calls_author ON confess_ai_calls (author, created_at);
