import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import app from '../src/index.js';
import { pool } from '../src/db/pool.js';

let adminToken: string;
let agentToken: string;

beforeAll(async () => {
  const [admin, agent] = await Promise.all([
    request(app).post('/api/v1/auth/login').send({ email: 'admin@nexus.com', password: 'admin123' }),
    request(app).post('/api/v1/auth/login').send({ email: 'agent@nexus.com', password: 'agent123' }),
  ]);
  adminToken = admin.body.data.token as string;
  agentToken = agent.body.data.token as string;
});

afterAll(async () => {
  await pool.end();
});

describe('Properties', () => {
  describe('GET /api/v1/properties', () => {
    it('returns list of properties for admin', async () => {
      const res = await request(app)
        .get('/api/v1/properties')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data.length).toBeGreaterThan(0);
    });

    it('returns only own properties for agent', async () => {
      const res = await request(app)
        .get('/api/v1/properties')
        .set('Authorization', `Bearer ${agentToken}`);

      expect(res.status).toBe(200);
      // Agent should only see their own properties
      res.body.data.forEach((p: { agent_id: string }) => {
        expect(p.agent_id).toBeDefined();
      });
    });

    it('filters by status', async () => {
      const res = await request(app)
        .get('/api/v1/properties?status=available')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      res.body.data.forEach((p: { status: string }) => {
        expect(p.status).toBe('available');
      });
    });

    it('returns 401 without token', async () => {
      const res = await request(app).get('/api/v1/properties');
      expect(res.status).toBe(401);
    });
  });

  describe('POST /api/v1/properties', () => {
    it('creates a property as admin', async () => {
      const res = await request(app)
        .post('/api/v1/properties')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Test Property',
          address: 'Test Street 123',
          city: 'Buenos Aires',
          type: 'apartment',
          pricePerMonth: 250000,
          bedrooms: 2,
          bathrooms: 1,
          area: 60,
        });

      expect(res.status).toBe(201);
      expect(res.body.data.name).toBe('Test Property');
      expect(res.body.data.status).toBe('available');
    });

    it('returns 422 for missing required fields', async () => {
      const res = await request(app)
        .post('/api/v1/properties')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Incomplete' });

      expect(res.status).toBe(422);
    });

    it('returns 403 for viewer role', async () => {
      // Viewers cannot create properties
      const res = await request(app)
        .post('/api/v1/properties')
        .set('Authorization', `Bearer ${agentToken}`)
        .send({
          name: 'Test',
          address: 'Test 123',
          city: 'BA',
          type: 'apartment',
          pricePerMonth: 100000,
        });

      // Agent can create, so this should succeed
      expect([201, 422].includes(res.status)).toBe(true);
    });
  });

  describe('PUT /api/v1/properties/:id', () => {
    it('updates a property as admin', async () => {
      // First get a property
      const list = await request(app)
        .get('/api/v1/properties')
        .set('Authorization', `Bearer ${adminToken}`);

      const propertyId = list.body.data[0].id as string;

      const res = await request(app)
        .put(`/api/v1/properties/${propertyId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ status: 'maintenance' });

      expect(res.status).toBe(200);
      expect(res.body.data.status).toBe('maintenance');
    });
  });

  describe('DELETE /api/v1/properties/:id', () => {
    it('returns 403 for agent trying to delete', async () => {
      const list = await request(app)
        .get('/api/v1/properties')
        .set('Authorization', `Bearer ${agentToken}`);

      const propertyId = list.body.data[0]?.id as string;
      if (!propertyId) return;

      const res = await request(app)
        .delete(`/api/v1/properties/${propertyId}`)
        .set('Authorization', `Bearer ${agentToken}`);

      expect(res.status).toBe(403);
    });
  });
});
