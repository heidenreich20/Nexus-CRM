import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { config } from './config/index.js';
import { errorHandler } from './middleware/error.js';
import { authRouter } from './modules/auth/auth.router.js';
import { agentsRouter } from './modules/agents/agents.router.js';
import { propertiesRouter } from './modules/properties/properties.router.js';
import { tenantsRouter } from './modules/tenants/tenants.router.js';
import { paymentsRouter } from './modules/payments/payments.router.js';
import { dashboardRouter } from './modules/dashboard/dashboard.router.js';

const app = express();

// ─── Security ─────────────────────────────────────────────────────────────────
app.use(helmet());
app.use(cors({
  origin: [
    'http://localhost:5173', 
    'http://localhost:5174', 
    config.corsOrigin
  ],
  credentials: true,
}));
app.use(express.json({ limit: '10kb' }));

// ─── Health ───────────────────────────────────────────────────────────────────
app.get('/health', (_req, res) => {
  res.json({ status: 'healthy', service: 'crm-api', version: '1.0.0' });
});

// ─── Routes ───────────────────────────────────────────────────────────────────
app.use('/api/v1/auth',       authRouter);
app.use('/api/v1/agents',     agentsRouter);
app.use('/api/v1/properties', propertiesRouter);
app.use('/api/v1/tenants',    tenantsRouter);
app.use('/api/v1/payments',   paymentsRouter);
app.use('/api/v1/dashboard',  dashboardRouter);

// ─── 404 ──────────────────────────────────────────────────────────────────────
app.use((_req, res) => {
  res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Route not found' } });
});

// ─── Error handler ────────────────────────────────────────────────────────────
app.use(errorHandler);

// ─── Start ────────────────────────────────────────────────────────────────────
app.listen(config.port, () => {
  console.log(`🚀 CRM API running on http://localhost:${config.port}`);
  console.log(`   Environment: ${config.isDev ? 'development' : 'production'}`);
});

export default app;
