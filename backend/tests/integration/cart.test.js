import { jest } from '@jest/globals';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { createFakePrisma } from '../helpers/fakePrisma.js';

const fakePrisma = createFakePrisma();
jest.unstable_mockModule('../../src/config/prisma.js', () => ({ default: fakePrisma }));
const { default: app } = await import('../../src/app.js');

let mao;
let ada;

const tokenFor = (id) => {
  fakePrisma._users.push({ id, role: 'CUSTOMER', tokenVersion: 0 });
  return `Bearer ${jwt.sign({ id, tokenVersion: 0 }, process.env.JWT_SECRET)}`;
};

const add = (body, auth = mao) => request(app).post('/api/cart').set('Authorization', auth).send(body);
const view = (auth = mao) => request(app).get('/api/cart').set('Authorization', auth);

beforeEach(() => {
  for (const list of [fakePrisma._users, fakePrisma._foods, fakePrisma._carts, fakePrisma._cartItems]) {
    list.length = 0;
  }
  fakePrisma._foods.push(
    { id: 'rice', name: 'Jollof Rice', price: 2500.1, isAvailable: true },
    { id: 'soup', name: 'Egusi Soup', price: 1000, isAvailable: false },
  );
  mao = tokenFor('mao');
  ada = tokenFor('ada');
});

describe('cart', () => {
  it('needs a token', async () => {
    expect((await request(app).get('/api/cart')).status).toBe(401);
  });

  it('starts empty', async () => {
    expect((await view()).body.data).toEqual({ items: [], total: 0 });
  });

  it('adds a meal, then increases it instead of duplicating it', async () => {
    await add({ foodId: 'rice' });
    const res = await add({ foodId: 'rice', quantity: 2 });

    expect(res.status).toBe(201);
    expect(res.body.data.items).toHaveLength(1);
    expect(res.body.data.items[0].quantity).toBe(3);
    expect(res.body.data.total).toBe(7500.3);
  });

  it('rejects bad quantities, and more than 20 of a meal', async () => {
    for (const quantity of [0, -1, 1.5, 21, 'two']) {
      expect((await add({ foodId: 'rice', quantity })).status).toBe(400);
    }
    await add({ foodId: 'rice', quantity: 20 });
    expect((await add({ foodId: 'rice' })).status).toBe(400);
  });

  it('rejects missing and unavailable meals', async () => {
    expect((await add({ foodId: 'nothing' })).status).toBe(404);
    expect((await add({ foodId: 'soup' })).status).toBe(409);
  });

  it('updates and removes an item', async () => {
    await add({ foodId: 'rice' });

    const updated = await request(app).put('/api/cart/rice').set('Authorization', mao).send({ quantity: 5 });
    expect(updated.body.data.items[0].quantity).toBe(5);

    const removed = await request(app).delete('/api/cart/rice').set('Authorization', mao);
    expect(removed.body.data.items).toEqual([]);
  });

  it("keeps each user's cart private", async () => {
    await add({ foodId: 'rice' });

    expect((await view(ada)).body.data.items).toEqual([]);
    expect((await request(app).delete('/api/cart/rice').set('Authorization', ada)).status).toBe(404);
    expect((await view()).body.data.items).toHaveLength(1);
  });
});
