-- WBS 1.5.3 / CR-04: durable recognition admission and retry outcomes.
-- A pending row is intentionally never redispatched automatically after a crash.
CREATE TABLE IF NOT EXISTS vision_attempts (
    id VARCHAR(64) PRIMARY KEY,
    input_digest VARCHAR(64) NOT NULL,
    response_status INTEGER NOT NULL DEFAULT 0,
    response_body TEXT,
    quota_row_id VARCHAR(64)
);
