import { jest } from '@jest/globals';
import request from 'supertest';
import { createFakePrisma } from '../helpers/fakePrisma.js';

// Replace the real database client BEFORE the app is imported.
jest.unstable_mockModule('../../src/config/prisma.js', () => ({
  default: createFakePrisma(),
}));
const { default: app } = await import('../../src/app.js');

describe('GET /api/health', () => {
  it('returns 200 with the standard success shape', async () => {
    const res = await request(app).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.message).toBe('API is running');
    expect(typeof res.body.data.uptime).toBe('number');
  });
});

describe('unknown routes', () => {
  it('returns a 404 in the standard error shape', async () => {
    const res = await request(app).get('/api/does-not-exist');

    expect(res.status).toBe(404);
    expect(res.body).toEqual({
      success: false,
      message: 'Route not found: GET /api/does-not-exist',
    });
  });
});

describe('malformed request bodies', () => {
  it('returns 400 for invalid JSON', async () => {
    const res = await request(app)
      .post('/api/health')
      .set('Content-Type', 'application/json')
      .send('{"broken":');

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ success: false, message: 'Invalid JSON in request body' });
  });

  it('returns 413 for a body over the size limit', async () => {
    const res = await request(app)
      .post('/api/health')
      .set('Content-Type', 'application/json')
      .send({ big: 'x'.repeat(20000) });

    expect(res.status).toBe(413);
    expect(res.body.success).toBe(false);
  });
});

describe('security headers', () => {
  it('sets helmet headers and hides x-powered-by', async () => {
    const res = await request(app).get('/api/health');

    expect(res.headers['x-powered-by']).toBeUndefined();
    expect(res.headers['x-content-type-options']).toBe('nosniff');
  });
});

describe('API docs', () => {
  it('serves the OpenAPI spec', async () => {
    const res = await request(app).get('/api/docs/json');

    expect(res.status).toBe(200);
    expect(res.body.openapi).toBe('3.0.3');
    expect(Object.keys(res.body.paths)).toEqual(
      expect.arrayContaining(['/api/auth/login', '/api/foods', '/api/cart', '/api/orders', '/api/admin/orders/{id}/status']),
    );
  });

  it('serves the Swagger page', async () => {
    const res = await request(app).get('/api/docs/');
    expect(res.status).toBe(200);
    expect(res.text).toContain('swagger');
  });
});
