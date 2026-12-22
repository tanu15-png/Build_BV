ALTER TABLE orders ADD COLUMN receipt_state text
  CHECK (receipt_state IN ('pending', 'claimed', 'submitted'));
CREATE INDEX orders_pending_receipt ON orders (canteen_id, payment_paid_at, id)
  WHERE receipt_state = 'pending';
