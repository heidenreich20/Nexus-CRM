import { Router } from 'express';
import type { Request, Response, NextFunction, } from 'express';
import { z } from 'zod';
import { query } from '../../db/pool.js';
import { authenticate, requireRole, scopeToAgent } from '../../middleware/auth.js';
import { NotFoundError, ValidationError, AppError } from '../../middleware/error.js';

const router = Router();

// All property routes require authentication
router.use(authenticate);

const propertySchema = z.object({
  name:           z.string().min(2).max(255),
  address:        z.string().min(5),
  city:           z.string().min(2),
  type:           z.enum(['apartment', 'house', 'studio', 'commercial']),
  status:         z.enum(['available', 'occupied', 'maintenance', 'reserved']).optional(),
  price_per_month:  z.number().positive(),
  bedrooms:       z.number().int().min(0).optional(),
  bathrooms:      z.number().int().min(1).optional(),
  area:           z.number().positive().optional(),
  image_url:       z.string().url().optional(),
  notes:          z.string().optional(),
});

// ─── GET /properties ─────────────────────────────────────────────────────────
router.get('/', scopeToAgent, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { agentId, status, city, search } = req.query as Record<string, string>;

    let sql = `
      SELECT
        p.*,
        a.name AS agent_name,
        t.name AS tenant_name,
        l.end_date AS lease_end
      FROM properties p
      LEFT JOIN agents a ON a.id = p.agent_id
      LEFT JOIN leases l ON l.property_id = p.id AND l.active = true
      LEFT JOIN tenants t ON t.id = l.tenant_id
      WHERE 1=1
    `;
    const params: unknown[] = [];

    if (agentId) {
      params.push(agentId);
      sql += ` AND p.agent_id = $${params.length}`;
    }
    if (status) {
      params.push(status);
      sql += ` AND p.status = $${params.length}`;
    }
    if (city) {
      params.push(city);
      sql += ` AND p.city ILIKE $${params.length}`;
    }
    if (search) {
      params.push(`%${search}%`);
      sql += ` AND (p.name ILIKE $${params.length} OR p.address ILIKE $${params.length})`;
    }

    sql += ' ORDER BY p.created_at DESC';

    const result = await query(sql, params);
    res.json({ success: true, data: result.rows });
  } catch (err) {
    next(err);
  }
});

// ─── GET /properties/:id ──────────────────────────────────────────────────────
router.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await query(`
      SELECT
        p.*,
        a.name AS agent_name,
        t.id AS tenant_id, t.name AS tenant_name, t.email AS tenant_email, t.phone AS tenant_phone,
        l.id AS lease_id, l.monthly_rent, l.start_date, l.end_date
      FROM properties p
      LEFT JOIN agents a ON a.id = p.agent_id
      LEFT JOIN leases l ON l.property_id = p.id AND l.active = true
      LEFT JOIN tenants t ON t.id = l.tenant_id
      WHERE p.id = $1
    `, [req.params['id']]);

    if (!result.rows[0]) throw new NotFoundError('Property');
    res.json({ success: true, data: result.rows[0] });
  } catch (err) {
    next(err);
  }
});

// ─── POST /properties ─────────────────────────────────────────────────────────
router.post(
  '/',
  requireRole('admin', 'agent'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const body = propertySchema.safeParse(req.body);
      if (!body.success) throw new ValidationError('Invalid property data', body.error.flatten());

      const d = body.data;
      const agentId = req.agent.role === 'admin' && req.body.agentId
        ? req.body.agentId
        : req.agent.sub;

      const result = await query(`
        INSERT INTO properties
          (name, address, city, type, status, price_per_month, bedrooms, bathrooms, area, image_url, notes, agent_id)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
        RETURNING *
      `, [
        d.name, d.address, d.city, d.type, d.status ?? 'available',
        d.price_per_month, d.bedrooms ?? 0, d.bathrooms ?? 1,
        d.area ?? null, d.image_url ?? null, d.notes ?? null, agentId,
      ]);

      res.status(201).json({ success: true, data: result.rows[0] });
    } catch (err) {
      next(err);
    }
  }
);

// ─── PUT /properties/:id ──────────────────────────────────────────────────────
router.put(
  '/:id',
  requireRole('admin', 'agent'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const body = propertySchema.partial().safeParse(req.body);
      if (!body.success) throw new ValidationError('Invalid property data', body.error.flatten());

      const existing = await query('SELECT * FROM properties WHERE id = $1', [req.params['id']]);
      if (!existing.rows[0]) throw new NotFoundError('Property');

      // Agents can only edit their own properties
      if (req.agent.role === 'agent' && existing.rows[0].agent_id !== req.agent.sub) {
        throw new NotFoundError('Property');
      }

      const d = body.data;
      const result = await query(`
        UPDATE properties SET
          name            = COALESCE($1, name),
          address         = COALESCE($2, address),
          city            = COALESCE($3, city),
          type            = COALESCE($4, type),
          status          = COALESCE($5, status),
          price_per_month = COALESCE($6, price_per_month),
          bedrooms        = COALESCE($7, bedrooms),
          bathrooms       = COALESCE($8, bathrooms),
          area            = COALESCE($9, area),
          image_url       = COALESCE($10, image_url),
          notes           = COALESCE($11, notes)
        WHERE id = $12
        RETURNING *
      `, [
        d.name, d.address, d.city, d.type, d.status,
        d.price_per_month, d.bedrooms, d.bathrooms,
        d.area, d.image_url, d.notes, req.params['id'],
      ]);

      res.json({ success: true, data: result.rows[0] });
    } catch (err) {
      next(err);
    }
  }
);

// ─── DELETE /properties/:id ───────────────────────────────────────────────────
router.delete(
  '/:id',
  requireRole('admin'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      // Check if property has active leases
      const leases = await query(
        'SELECT id FROM leases WHERE property_id = $1 AND active = true',
        [req.params['id']]
      );

      if (leases.rows.length > 0) {
        throw new AppError(
          'Cannot delete a property with active leases. End the lease first.',
          409,
          'CONFLICT'
        );
      }

      const result = await query(
        'DELETE FROM properties WHERE id = $1 RETURNING id',
        [req.params['id']]
      );
      if (!result.rows[0]) throw new NotFoundError('Property');
      res.json({ success: true, data: { message: 'Property deleted' } });
    } catch (err) {
      next(err);
    }
  }
);


export { router as propertiesRouter };
