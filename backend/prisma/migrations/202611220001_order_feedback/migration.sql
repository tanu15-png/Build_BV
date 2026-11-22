ALTER TABLE orders ADD COLUMN feedback VARCHAR(1000), ADD COLUMN feedback_at TIMESTAMPTZ;
ALTER TABLE orders ADD CONSTRAINT orders_feedback_valid CHECK (
  (feedback IS NULL AND feedback_at IS NULL) OR
  (feedback IS NOT NULL AND char_length(btrim(feedback)) BETWEEN 1 AND 1000 AND feedback_at IS NOT NULL AND status = 'COLLECTED')
);
