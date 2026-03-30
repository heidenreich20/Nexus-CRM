import { Router } from 'express';
import type { Request, Response, NextFunction } from 'express';
import { query } from '../../db/pool.js';
import { authenticate, scopeToAgent } from '../../middleware/auth.js';

const router = Router();
router.use(authenticate);

router.get('/stats', scopeToAgent, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { agentId } = req.query as Record<string, string>;
    const agentFilter = agentId ?? null;
    const [properties, tenants, payments] = await Promise.all([
      // Property stats
      query(`
        SELECT
          COUNT(*)                                           AS total,
          COUNT(*) FILTER (WHERE status = 'occupied')        AS occupied,
          COUNT(*) FILTER (WHERE status = 'available')       AS available,
          COUNT(*) FILTER (WHERE status = 'maintenance')     AS maintenance,
          COUNT(*) FILTER (WHERE status = 'reserved')        AS reserved
        FROM properties
        WHERE ($1::uuid IS NULL OR agent_id = $1)
      `, [agentFilter]),

      // Tenant stats
      query(`
        SELECT
          COUNT(*)                                        AS total,
          COUNT(*) FILTER (WHERE t.status = 'active')    AS active,
          COUNT(*) FILTER (WHERE t.status = 'pending')   AS pending,
          COUNT(*) FILTER (WHERE t.status = 'inactive')  AS inactive
        FROM tenants t
        LEFT JOIN leases l ON l.tenant_id = t.id AND l.active = true
        LEFT JOIN properties p ON p.id = l.property_id
        WHERE ($1::uuid IS NULL OR t.agent_id = $1)
      `, [agentFilter]),

      // Payment stats (current month)
      query(`
        SELECT
          COALESCE(SUM(pay.amount) FILTER (WHERE pay.status = 'paid'),    0) AS monthly_revenue,
          COUNT(*)               FILTER (WHERE pay.status = 'pending')       AS pending_payments,
          COUNT(*)               FILTER (WHERE pay.status = 'overdue')       AS overdue_payments
        FROM payments pay
        JOIN properties p ON p.id = pay.property_id
        WHERE
          ($1::uuid IS NULL OR p.agent_id = $1)
          AND DATE_TRUNC('month', pay.due_date) = DATE_TRUNC('month', NOW())
      `, [agentFilter]),
    ]);

    const p = properties.rows[0];
    const t = tenants.rows[0];
    const pay = payments.rows[0];

    const total = Number(p.total);
    const occupied = Number(p.occupied);

    res.json({
      success: true,
      data: {
        totalProperties:    total,
        occupiedProperties: occupied,
        availableProperties: Number(p.available),
        maintenanceProperties: Number(p.maintenance),
        reservedProperties: Number(p.reserved),
        occupancyRate:      total > 0 ? Math.round((occupied / total) * 100) : 0,
        totalTenants:       Number(t.total),
        activeTenants:      Number(t.active),
        pendingTenants:     Number(t.pending),
        monthlyRevenue:     Number(pay.monthly_revenue),
        pendingPayments:    Number(pay.pending_payments),
        overduePayments:    Number(pay.overdue_payments),
      },
    });
  } catch (err) {
    next(err);
  }
});

export { router as dashboardRouter };
