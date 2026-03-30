import { Router } from 'express';
import type { Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { query } from '../../db/pool.js';
import { authenticate, requireRole } from '../../middleware/auth.js';
import { NotFoundError, ValidationError } from '../../middleware/error.js';
import { config } from '../../config/index.js';

const router = Router();
router.use(authenticate);

const agentSchema = z.object({
  name:     z.string().min(2).max(255),
  email:    z.string().email(),
  password: z.string().min(8).optional(),
  role:     z.enum(['admin', 'agent', 'viewer']).optional(),
  phone:    z.string().optional(),
});

// ─── GET /agents ──────────────────────────────────────────────────────────────
router.get('/', requireRole('admin'), async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await query(
      'SELECT id, name, email, role, phone, active, created_at FROM agents ORDER BY name'
    );
    res.json({ success: true, data: result.rows });
  } catch (err) {
    next(err);
  }
});

// ─── POST /agents ─────────────────────────────────────────────────────────────
router.post(
  '/',
  requireRole('admin'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const body = agentSchema.safeParse(req.body);
      if (!body.success) throw new ValidationError('Invalid agent data', body.error.flatten());

      const d = body.data;
      if (!d.password) throw new ValidationError('Password is required');

      const hash = await bcrypt.hash(d.password, config.bcryptRounds);

      const result = await query(`
        INSERT INTO agents (name, email, password_hash, role, phone)
        VALUES ($1,$2,$3,$4,$5)
        RETURNING id, name, email, role, phone, active, created_at
      `, [d.name, d.email, hash, d.role ?? 'agent', d.phone ?? null]);

      res.status(201).json({ success: true, data: result.rows[0] });
    } catch (err) {
      next(err);
    }
  }
);

// ─── PATCH /agents/:id/active ─────────────────────────────────────────────────
router.patch(
  '/:id/active',
  requireRole('admin'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { active } = z.object({ active: z.boolean() }).parse(req.body);

      const result = await query(
        'UPDATE agents SET active = $1 WHERE id = $2 RETURNING id, name, active',
        [active, req.params['id']]
      );

      if (!result.rows[0]) throw new NotFoundError('Agent');
      res.json({ success: true, data: result.rows[0] });
    } catch (err) {
      next(err);
    }
  }
);

export { router as agentsRouter };
