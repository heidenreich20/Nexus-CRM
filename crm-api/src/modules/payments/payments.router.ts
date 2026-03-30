import { Router } from 'express';
import type { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { query } from '../../db/pool.js';
import { authenticate, requireRole, scopeToAgent } from '../../middleware/auth.js';
import { NotFoundError, ValidationError } from '../../middleware/error.js';

const router = Router();
router.use(authenticate);

const paymentSchema = z.object({
  leaseId:    z.string().uuid(),
  tenantId:   z.string().uuid(),
  propertyId: z.string().uuid(),
  amount:     z.number().positive(),
  dueDate:    z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  month:      z.string().min(1),
  notes:      z.string().optional(),
});

// ─── GET /payments ────────────────────────────────────────────────────────────
router.get('/', scopeToAgent, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { tenantId, propertyId, status, agentId } = req.query as Record<string, string>;

    let sql = `
      SELECT
        pay.*,
        t.name AS tenant_name,
        p.name AS property_name,
        p.agent_id
      FROM payments pay
      JOIN tenants t ON t.id = pay.tenant_id
      JOIN properties p ON p.id = pay.property_id
      WHERE 1=1
    `;
    const params: unknown[] = [];

    if (agentId) {
      params.push(agentId);
      sql += ` AND p.agent_id = $${params.length}`;
    }
    if (tenantId) {
      params.push(tenantId);
      sql += ` AND pay.tenant_id = $${params.length}`;
    }
    if (propertyId) {
      params.push(propertyId);
      sql += ` AND pay.property_id = $${params.length}`;
    }
    if (status) {
      params.push(status);
      sql += ` AND pay.status = $${params.length}`;
    }

    sql += ' ORDER BY pay.due_date DESC';

    const result = await query(sql, params);
    res.json({ success: true, data: result.rows });
  } catch (err) {
    next(err);
  }
});

// ─── POST /payments ───────────────────────────────────────────────────────────
router.post(
  '/',
  requireRole('admin', 'agent'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const body = paymentSchema.safeParse(req.body);
      if (!body.success) throw new ValidationError('Invalid payment data', body.error.flatten());

      const d = body.data;
      const result = await query(`
        INSERT INTO payments (lease_id, tenant_id, property_id, amount, due_date, status, month, notes)
        VALUES ($1,$2,$3,$4,$5,'pending',$6,$7)
        RETURNING *
      `, [d.leaseId, d.tenantId, d.propertyId, d.amount, d.dueDate, d.month, d.notes ?? null]);

      res.status(201).json({ success: true, data: result.rows[0] });
    } catch (err) {
      next(err);
    }
  }
);

// ─── PATCH /payments/:id/status ───────────────────────────────────────────────
router.patch(
  '/:id/status',
  requireRole('admin', 'agent'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { status, paidDate } = z.object({
        status:   z.enum(['paid', 'pending', 'overdue', 'partial']),
        paidDate: z.string().optional(),
      }).parse(req.body);

      const result = await query(`
        UPDATE payments SET
          status    = $1,
          paid_date = $2
        WHERE id = $3
        RETURNING *
      `, [status, paidDate ?? null, req.params['id']]);

      if (!result.rows[0]) throw new NotFoundError('Payment');
      res.json({ success: true, data: result.rows[0] });
    } catch (err) {
      next(err);
    }
  }
);

// ─── GET /payments/stats ──────────────────────────────────────────────────────
router.get('/stats', scopeToAgent, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { agentId } = req.query as Record<string, string>;

    const sql = `
      SELECT
        COUNT(*) FILTER (WHERE pay.status = 'paid')    AS paid_count,
        COUNT(*) FILTER (WHERE pay.status = 'pending') AS pending_count,
        COUNT(*) FILTER (WHERE pay.status = 'overdue') AS overdue_count,
        SUM(pay.amount) FILTER (WHERE pay.status = 'paid')    AS total_paid,
        SUM(pay.amount) FILTER (WHERE pay.status = 'pending') AS total_pending,
        SUM(pay.amount) FILTER (WHERE pay.status = 'overdue') AS total_overdue
      FROM payments pay
      JOIN properties p ON p.id = pay.property_id
      WHERE ($1::uuid IS NULL OR p.agent_id = $1)
    `;

    const result = await query(sql, [agentId ?? null]);
    res.json({ success: true, data: result.rows[0] });
  } catch (err) {
    next(err);
  }
});

export { router as paymentsRouter };
