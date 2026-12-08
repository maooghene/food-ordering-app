import { jest } from '@jest/globals';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { createFakePrisma } from '../helpers/fakePrisma.js';

const fakePrisma = createFakePrisma();
jest.unstable_mockModule('../../src/config/prisma.js', () => ({ default: fakePrisma }));
const { default: app } = await import('../../src/app.js');

const MISSING_ID = '00000000-0000-0000-0000-000000000000';
const meal = { name: 'Jollof Rice', price: 2500 };

let admin;
let customer;

const tokenFor = (id, role) => {
  fakePrisma._users.push({ id, role, tokenVersion: 0 });
  return `Bearer ${jwt.sign({ id, tokenVersion: 0 }, process.env.JWT_SECRET)}`;
};

const create = (body = meal, auth = admin) =>
  request(app).post('/api/admin/foods').set('Authorization', auth).send(body);

beforeEach(() => {
  fakePrisma._users.length = 0;
  fakePrisma._foods.length = 0;
  admin = tokenFor('admin-1', 'ADMIN');
  customer = tokenFor('customer-1', 'CUSTOMER');
});

describe('admin meal endpoints', () => {
  it('lets an admin create a meal', async () => {
    const res = await create();

    expect(res.status).toBe(201);
    expect(res.body.data.food).toMatchObject(meal);
  });

  it('accepts form data', async () => {
    const res = await request(app)
      .post('/api/admin/foods')
      .set('Authorization', admin)
      .type('form')
      .send({ name: 'Suya', price: '1500.50', isAvailable: 'false' });

    expect(res.status).toBe(201);
    expect(res.body.data.food).toMatchObject({ price: 1500.5, isAvailable: false });
  });

  it('blocks customers (403) and visitors (401)', async () => {
    expect((await create(meal, customer)).status).toBe(403);
    expect((await request(app).post('/api/admin/foods').send(meal)).status).toBe(401);
    expect(fakePrisma._foods).toHaveLength(0);
  });

  it('rejects invalid input', async () => {
    const res = await create({ name: 'x', price: -5 });

    expect(res.status).toBe(400);
    expect(res.body.errors.map((e) => e.field)).toEqual(['name', 'price']);
  });

  it('updates and deletes a meal', async () => {
    const { id } = (await create()).body.data.food;

    const updated = await request(app)
      .put(`/api/admin/foods/${id}`)
      .set('Authorization', admin)
      .send({ price: 3000 });
    expect(updated.body.data.food).toMatchObject({ name: 'Jollof Rice', price: 3000 });

    const deleted = await request(app).delete(`/api/admin/foods/${id}`).set('Authorization', admin);
    expect(deleted.status).toBe(200);
    expect((await request(app).get(`/api/foods/${id}`)).status).toBe(404);
  });

  it('returns 404 for a missing meal', async () => {
    const res = await request(app).delete(`/api/admin/foods/${MISSING_ID}`).set('Authorization', admin);

    expect(res.status).toBe(404);
  });
});

describe('public meal endpoints', () => {
  beforeEach(async () => {
    await create({ name: 'Jollof Rice', price: 2500 });
    await create({ name: 'Fried Rice', price: 3000 });
    await create({ name: 'Moi Moi', price: 500 });
    await create({ name: 'Sold Out Rice', price: 1000, isAvailable: false });
  });

  it('lists only available meals, without a token', async () => {
    const res = await request(app).get('/api/foods');

    expect(res.status).toBe(200);
    expect(res.body.meta.total).toBe(3);
  });

  it('searches, filters by price and paginates', async () => {
    const res = await request(app).get('/api/foods?search=rice&maxPrice=2800&limit=1');

    expect(res.body.data.foods.map((f) => f.name)).toEqual(['Jollof Rice']);
    expect(res.body.meta).toEqual({ page: 1, limit: 1, total: 1, totalPages: 1 });
  });

  it('returns 400 for a badly formed id', async () => {
    expect((await request(app).get('/api/foods/abc')).status).toBe(400);
  });
});
