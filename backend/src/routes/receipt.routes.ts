import { createHash, timingSafeEqual } from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import type { Config } from '../config/env.js';
import type { PrismaClient } from '../generated/prisma/client.js';

const digest = (value: string) => createHash('sha256').update(value).digest();
const slipFields = {
  id: true, orderCode: true, executionMode: true, totalPaise: true,
  items: { select: { name: true, quantity: true }, orderBy: { id: 'asc' } },
} as const;

export function receiptRouter(config: Config, db: PrismaClient) {
  const router = Router();
  const outlet = config.RECEIPT_CANTEEN_ID;
  router.use((req, res, next) => {
    if (!outlet || !config.RECEIPT_AGENT_TOKEN) { res.sendStatus(404); return; }
    if (!timingSafeEqual(digest(req.get('authorization') ?? ''), digest('Bearer ' + config.RECEIPT_AGENT_TOKEN))) {
      res.sendStatus(401); return;
    }
    res.setHeader('Cache-Control', 'no-store');
    next();
  });
  router.get('/preview/:id', async (req, res) => {
    const id = z.uuid().safeParse(req.params.id);
    if (!id.success) { res.sendStatus(400); return; }
    const receipt = await db.order.findFirst({ where: {
      id: id.data, canteenId: outlet!, executionMode: 'RAZORPAY_TEST', paymentStatus: 'PAID',
    }, select: slipFields });
    if (!receipt) { res.sendStatus(404); return; }
    res.json({ receipt });
  });
  router.post('/next', async (_req, res) => {
    const receipt = await db.$transaction(async tx => {
      const [job] = await tx.$queryRaw<{id: string}[]>`
        UPDATE orders SET receipt_state = 'claimed' WHERE id = (
          SELECT id FROM orders WHERE canteen_id = ${outlet}::uuid AND receipt_state = 'pending'
          ORDER BY payment_paid_at, id LIMIT 1 FOR UPDATE SKIP LOCKED
        ) RETURNING id`;
      if (!job) return null;
      return tx.order.findUniqueOrThrow({ where: { id: job.id }, select: slipFields });
    });
    res.json({ receipt });
  });
  router.post('/:id/submitted', async (req, res) => {
    const id = z.uuid().safeParse(req.params.id);
    if (!id.success) { res.sendStatus(400); return; }
    const count = await db.$executeRaw`UPDATE orders SET receipt_state = 'submitted'
      WHERE id = ${id.data}::uuid AND canteen_id = ${outlet}::uuid AND receipt_state IN ('claimed','submitted')`;
    res.sendStatus(count ? 204 : 404);
  });
  return router;
}
