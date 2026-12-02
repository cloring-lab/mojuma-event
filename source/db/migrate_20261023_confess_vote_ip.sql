-- 2026-10-23 회피자의 고백 표 조작 방지: 표마다 IP(HMAC 16자, 고백 author와 같은 방식)를 같이 남겨
-- 같은 IP에서 신고 1표·공감 3표까지만 센다(functions/_lib/vote.js). 기존 표는 ip가 NULL — 상한 계산에서 빠질 뿐 그대로 유효
ALTER TABLE confess_votes ADD COLUMN ip TEXT;
CREATE INDEX IF NOT EXISTS confess_votes_ip ON confess_votes (post_id, kind, ip);
