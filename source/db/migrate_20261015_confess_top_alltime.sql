-- 10/15: 공범순을 「오늘」에서 「전체 누적」으로 — 날짜 없이 공감 순으로 뽑는 색인
CREATE INDEX IF NOT EXISTS confess_top_all ON confess_posts (site, hidden, amen);
