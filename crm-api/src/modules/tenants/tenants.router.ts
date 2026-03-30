import { Router } from 'express';
import type { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { query, pool } from '../../db/pool.js';
import { authenticate, requireRole, scopeToAgent } from '../../middleware/auth.js';
import { NotFoundError, ValidationError, AppError } from '../../middleware/error.js';

const router = Router();
router.use(authenticate);

// ─── Schema Actualizado ───────────────────────────────────────────────────────
// Agregamos property_id y monthly_rent para que Zod no los descarte
const tenantSchema = z.object({
  name:   z.string().min(2),
  email:  z.string().email(),
  phone:  z.string().min(6),
  dni:    z.string().min(7),
  status: z.enum(['active', 'inactive', 'pending']).optional(),
  notes:  z.string().optional(),
  property_id: z.string().uuid().nullable().optional(),
  monthly_rent: z.number().optional(), 
});

// ─── GET /tenants ─────────────────────────────────────────────────────────────
router.get('/', scopeToAgent, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { agentId, status, search } = req.query as Record<string, string>;
    let sql = `
      SELECT
        t.*,
        a.name AS agent_name,
        p.id AS property_id, p.name AS property_name,
        l.monthly_rent, l.start_date, l.end_date
      FROM tenants t
      LEFT JOIN agents a ON a.id = t.agent_id
      LEFT JOIN leases l ON l.tenant_id = t.id AND l.active = true
      LEFT JOIN properties p ON p.id = l.property_id
      WHERE 1=1
    `;
    const params: unknown[] = [];

    if (agentId) {
      params.push(agentId);
      sql += ` AND t.agent_id = $${params.length}`;
    }
    if (status) {
      params.push(status);
      sql += ` AND t.status = $${params.length}`;
    }
    if (search) {
      params.push(`%${search}%`);
      sql += ` AND (t.name ILIKE $${params.length} OR t.email ILIKE $${params.length} OR t.dni ILIKE $${params.length})`;
    }

    sql += ' ORDER BY t.created_at DESC';

    const result = await query(sql, params);
    res.json({ success: true, data: result.rows });
  } catch (err) {
    next(err);
  }
});

// ─── GET /tenants/:id ─────────────────────────────────────────────────────────
router.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await query(`
      SELECT
        t.*,
        p.id AS property_id, p.name AS property_name,
        l.id AS lease_id, l.monthly_rent, l.start_date, l.end_date
      FROM tenants t
      LEFT JOIN leases l ON l.tenant_id = t.id AND l.active = true
      LEFT JOIN properties p ON p.id = l.property_id
      WHERE t.id = $1
    `, [req.params['id']]);

    if (!result.rows[0]) throw new NotFoundError('Tenant');
    res.json({ success: true, data: result.rows[0] });
  } catch (err) {
    next(err);
  }
});

// ─── POST /tenants ────────────────────────────────────────────────────────────
router.post(
  '/',
  requireRole('admin', 'agent'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const body = tenantSchema.safeParse(req.body);
      if (!body.success) throw new ValidationError('Invalid tenant data', body.error.flatten());

      const d = body.data;
      const result = await query(`
        INSERT INTO tenants (name, email, phone, dni, status, notes, agent_id)
        VALUES ($1,$2,$3,$4,$5,$6,$7)
        RETURNING *
      `, [d.name, d.email, d.phone, d.dni, d.status ?? 'pending', d.notes ?? null, req.agent.sub]);

      res.status(201).json({ success: true, data: result.rows[0] });
    } catch (err) {
      next(err);
    }
  }
);

// ─── PUT /tenants/:id ─────────────────────────────────────────────────────────
// router.put(
//   '/:id',
//   requireRole('admin', 'agent'),
//   async (req: Request, res: Response, next: NextFunction) => {
//     const client = await pool.connect();

//     try {
//       const tenantId = req.params['id'];
//       const body = tenantSchema.partial().safeParse(req.body);

//       if (!body.success) {
//         throw new ValidationError('Invalid tenant data', body.error.flatten());
//       }

//       const d = body.data;
//       const currentMonth = new Intl.DateTimeFormat('es-AR', { month: 'long', year: 'numeric' }).format(new Date());

//       // 1. Verificar existencia y obtener la propiedad actual antes del cambio
//       const existing = await client.query(`
//         SELECT t.*, l.property_id as current_property_id, l.id as current_lease_id
//         FROM tenants t
//         LEFT JOIN leases l ON l.tenant_id = t.id AND l.active = true
//         WHERE t.id = $1
//       `, [tenantId]);

//       if (!existing.rows[0]) throw new NotFoundError('Tenant');

//       if (req.agent.role === 'agent' && existing.rows[0].agent_id !== req.agent.sub) {
//         throw new NotFoundError('Tenant');
//       }

//       const currentPropertyId = existing.rows[0].current_property_id;
//       const currentLeaseId = existing.rows[0].current_lease_id;

//       await client.query('BEGIN');

//       // 2. Actualizar Datos Básicos del Inquilino
//       const tenantResult = await client.query(`
//         UPDATE tenants SET
//           name   = COALESCE($1, name),
//           email  = COALESCE($2, email),
//           phone  = COALESCE($3, phone),
//           dni    = COALESCE($4, dni),
//           status = COALESCE($5, status),
//           notes  = COALESCE($6, notes)
//         WHERE id = $7
//         RETURNING *
//       `, [d.name, d.email, d.phone, d.dni, d.status, d.notes, tenantId]);

//       // 3. Lógica de Cambio de Propiedad / Nuevo Contrato
//       if (d.property_id !== undefined && d.property_id !== currentPropertyId) {
        
//         // A. SIEMPRE Liberar la propiedad anterior (si existía)
//         if (currentPropertyId) {
//           await client.query(
//             "UPDATE properties SET status = 'available' WHERE id = $1",
//             [currentPropertyId]
//           );
//         }

//         // B. SIEMPRE Desactivar contratos actuales
//         await client.query(
//           "UPDATE leases SET active = false WHERE tenant_id = $1",
//           [tenantId]
//         );

//         // C. ¿Es una propiedad NUEVA o solo estamos quitando la anterior?
//         if (d.property_id !== null) {
//           // Crear el nuevo contrato
//           const leaseResult = await client.query(`
//             INSERT INTO leases (property_id, tenant_id, monthly_rent, start_date, end_date, active)
//             VALUES ($1, $2, $3, NOW(), NOW() + INTERVAL '1 year', true)
//             RETURNING id
//           `, [d.property_id, tenantId, d.monthly_rent || 0]);

//           const newLeaseId = leaseResult.rows[0].id;

//           // Generar primer pago
//           await client.query(`
//             INSERT INTO payments (lease_id, tenant_id, property_id, amount, due_date, status, month)
//             VALUES ($1, $2, $3, $4, CURRENT_DATE + INTERVAL '5 days', 'pending', $5)
//           `, [newLeaseId, tenantId, d.property_id, d.monthly_rent || 0, currentMonth]);

//           // Ocupar la nueva propiedad
//           await client.query(
//             "UPDATE properties SET status = 'occupied' WHERE id = $1",
//             [d.property_id]
//           );
//         } else {
//           // Si d.property_id es null, opcionalmente podrías pasar al inquilino a 'inactive'
//           await client.query(
//             "UPDATE tenants SET status = 'inactive' WHERE id = $1",
//             [tenantId]
//           );
//         }
//       } 
      
//       // Caso 2: Solo actualiza la renta del contrato actual
//       else if (currentPropertyId && d.monthly_rent) {
//         // Actualizar el contrato
//         await client.query(`
//           UPDATE leases SET monthly_rent = $1 
//           WHERE id = $2
//         `, [d.monthly_rent, currentLeaseId]);

//         // 🆕 ACTUALIZAR EL PAGO PENDIENTE: Si el inquilino aún no pagó este mes, 
//         // actualizamos el monto del pago para que las estadísticas coincidan.
//         await client.query(`
//           UPDATE payments SET amount = $1 
//           WHERE lease_id = $2 AND status = 'pending' AND month = $3
//         `, [d.monthly_rent, currentLeaseId, currentMonth]);
//       }

//       await client.query('COMMIT');
//       res.json({ success: true, data: tenantResult.rows[0] });

//     } catch (err) {
//       await client.query('ROLLBACK');
//       next(err);
//     } finally {
//       client.release();
//     }
//   }
// );
router.put(
  '/:id',
  requireRole('admin', 'agent'),
  async (req: Request, res: Response, next: NextFunction) => {
    const client = await pool.connect();
    try {
      const tenantId = req.params['id'];
      const body = tenantSchema.partial().safeParse(req.body);
      if (!body.success) throw new ValidationError('Invalid data', body.error.flatten());

      const d = body.data;
      const currentMonth = new Intl.DateTimeFormat('es-AR', { month: 'long', year: 'numeric' }).format(new Date());

      // 1. Obtener estado actual del inquilino
      const existing = await client.query(`
        SELECT t.agent_id, l.property_id as current_property_id
        FROM tenants t
        LEFT JOIN leases l ON l.tenant_id = t.id AND l.active = true
        WHERE t.id = $1
      `, [tenantId]);

      if (!existing.rows[0]) throw new NotFoundError('Tenant');
      
      const currentPropertyId = existing.rows[0].current_property_id;

      await client.query('BEGIN');

      // 2. Lógica de Asignación Protegida
      if (d.property_id) {
        if (currentPropertyId && d.property_id !== currentPropertyId) {
          // 🚫 BLOQUEO: Ya tiene una propiedad, no se puede editar directamente
          throw new ValidationError('La propiedad es inmutable. Finalice el contrato actual antes de asignar una nueva.');
        } 
        
        if (!currentPropertyId) {
          // ✅ ASIGNACIÓN INICIAL: El inquilino estaba libre
          const leaseResult = await client.query(`
            INSERT INTO leases (property_id, tenant_id, monthly_rent, start_date, end_date, active)
            VALUES ($1, $2, $3, NOW(), NOW() + INTERVAL '1 year', true)
            RETURNING id
          `, [d.property_id, tenantId, d.monthly_rent || 0]);

          await client.query(`
            INSERT INTO payments (lease_id, tenant_id, property_id, amount, due_date, status, month)
            VALUES ($1, $2, $3, $4, CURRENT_DATE + INTERVAL '5 days', 'pending', $5)
          `, [leaseResult.rows[0].id, tenantId, d.property_id, d.monthly_rent || 0, currentMonth]);

          await client.query("UPDATE properties SET status = 'occupied' WHERE id = $1", [d.property_id]);
          await client.query("UPDATE tenants SET status = 'active' WHERE id = $1", [tenantId]);
        }
      }

      // 3. Actualizar datos básicos (siempre permitido)
      const tenantResult = await client.query(`
        UPDATE tenants SET
          name   = COALESCE($1, name),
          email  = COALESCE($2, email),
          phone  = COALESCE($3, phone),
          dni    = COALESCE($4, dni),
          notes  = COALESCE($5, notes)
        WHERE id = $6
        RETURNING *
      `, [d.name, d.email, d.phone, d.dni, d.notes, tenantId]);

      await client.query('COMMIT');
      res.json({ success: true, data: tenantResult.rows[0] });

    } catch (err) {
      await client.query('ROLLBACK');
      next(err);
    } finally {
      client.release();
    }
  }
);
// ─── DELETE /tenants/:id ──────────────────────────────────────────────────────
router.delete(
  '/:id',
  requireRole('admin'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const leases = await query(
        'SELECT id FROM leases WHERE tenant_id = $1 AND active = true',
        [req.params['id']]
      );

      if (leases.rows.length > 0) {
        throw new AppError(
          'No se puede eliminar un inquilino con contrato activo. Finalice el contrato primero.',
          409,
          'CONFLICT'
        );
      }

      const result = await query('DELETE FROM tenants WHERE id = $1 RETURNING id', [req.params['id']]);
      if (!result.rows[0]) throw new NotFoundError('Tenant');
      res.json({ success: true, data: { message: 'Tenant deleted' } });
    } catch (err) {
      next(err);
    }
  }
);

// POST /api/tenants/:id/terminate
router.post(
  '/:id/terminate',
  requireRole('admin', 'agent'),
  async (req: Request, res: Response, next: NextFunction) => {
    const client = await pool.connect();
    try {
      const tenantId = req.params['id'];
      const { reason } = req.body; // Recibimos el motivo desde el frontend

      // 1. Buscamos el contrato activo
      const activeLease = await client.query(`
        SELECT id, property_id 
        FROM leases 
        WHERE tenant_id = $1 AND active = true
        LIMIT 1
      `, [tenantId]);

      if (activeLease.rows.length === 0) {
        throw new ValidationError('El inquilino no tiene un contrato activo para finalizar.');
      }

      const { id: leaseId, property_id: propertyId } = activeLease.rows[0];

      // 2. VALIDACIÓN PROFESIONAL: Bloquear si hay deudas (status 'pending' o 'overdue')
      const unpaid = await client.query(`
        SELECT COUNT(*) as count 
        FROM payments 
        WHERE lease_id = $1 AND status IN ('pending', 'overdue')
      `, [leaseId]);

      const pendingCount = parseInt(unpaid.rows[0].count);

      if (pendingCount > 0) {
        throw new AppError(
          `No se puede finalizar el contrato. Existen ${pendingCount} pago(s) pendiente(s) o atrasados.`,
          400,
          'VALIDATION_ERROR'
        );
      }

      // 3. INICIO DE TRANSACCIÓN ATÓMICA
      await client.query('BEGIN');

      // 4. Actualizar Contrato con Auditoría
      // Usamos el CASE para end_date para evitar que rompa si el contrato empezó hoy
      await client.query(`
        UPDATE leases 
        SET 
          active = false, 
          terminated_at = NOW(),
          termination_reason = $2,
          end_date = CASE 
            WHEN start_date = CURRENT_DATE THEN CURRENT_DATE + INTERVAL '1 second'
            ELSE NOW()
          END
        WHERE id = $1
      `, [leaseId, reason || 'Finalización por el sistema']);

      // 5. Liberar la propiedad
      await client.query(`
        UPDATE properties SET status = 'available' WHERE id = $1
      `, [propertyId]);

      // 6. Cambiar estado del inquilino
      await client.query(`
        UPDATE tenants SET status = 'inactive' WHERE id = $1
      `, [tenantId]);

      // 7. Opcional: Cancelar pagos futuros que estén en 'draft' si los tuvieras
      // await client.query("UPDATE payments SET status = 'cancelled' WHERE lease_id = $1 AND status = 'pending'", [leaseId]);

      await client.query('COMMIT');

      res.json({ 
        success: true, 
        message: 'Contrato finalizado, propiedad liberada y registro de auditoría creado.' 
      });

    } catch (err) {
      await client.query('ROLLBACK');
      next(err);
    } finally {
      client.release();
    }
  }
);

export { router as tenantsRouter };
