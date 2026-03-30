import { z } from 'zod';

const env = z.object({
  PORT:             z.coerce.number().default(4000),
  NODE_ENV:         z.enum(['development', 'production', 'test']).default('development'),
  DATABASE_URL:     z.string().default('postgresql://crm:crm@localhost:5432/crm'),
  JWT_SECRET:       z.string().min(32).default('crm-dev-secret-change-in-production-32c'),
  JWT_EXPIRES_IN:   z.string().default('8h'),
  BCRYPT_ROUNDS:    z.coerce.number().default(10),
  CORS_ORIGIN:      z.string().default('http://localhost:5173'),
}).parse(process.env);

export const config = {
  port:          env.PORT,
  isDev:         env.NODE_ENV === 'development',
  isTest:        env.NODE_ENV === 'test',
  databaseUrl:   env.DATABASE_URL,
  jwt: {
    secret:      env.JWT_SECRET,
    expiresIn:   env.JWT_EXPIRES_IN,
  },
  bcryptRounds:  env.BCRYPT_ROUNDS,
  corsOrigin:    env.CORS_ORIGIN,
} as const;
