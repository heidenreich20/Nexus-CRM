import { Router } from 'express';
import type { Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { query } from '../../db/pool.js';
import { config } from '../../config/index.js';
import { authenticate } from '../../middleware/auth.js';
import { UnauthorizedError, ValidationError } from '../../middleware/error.js';

const router = Router();

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

router.post('/login', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = loginSchema.safeParse(req.body);
    if (!body.success) {
      throw new ValidationError('Invalid request body', body.error.flatten());
    }

    const { email, password } = body.data;

    const result = await query<{
      id: string; name: string; email: string;
      password_hash: string; role: string; active: boolean;
    }>(
      'SELECT id, name, email, password_hash, role, active FROM agents WHERE email = $1',
      [email]
    );

    const agent = result.rows[0];
    if (!agent || !agent.active) {
      throw new UnauthorizedError('Invalid credentials');
    }

    const valid = await bcrypt.compare(password, agent.password_hash);
    if (!valid) {
      throw new UnauthorizedError('Invalid credentials');
    }

    const token = jwt.sign(
      { sub: agent.id, email: agent.email, role: agent.role, name: agent.name },
      config.jwt.secret,
      { expiresIn: config.jwt.expiresIn }
    );

    res.json({
      success: true,
      data: {
        token,
        agent: {
          id: agent.id,
          name: agent.name,
          email: agent.email,
          role: agent.role,
        },
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/me', authenticate, (req: Request, res: Response) => {
  res.json({ success: true, data: req.agent });
});

export { router as authRouter };
