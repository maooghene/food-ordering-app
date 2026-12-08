import { jest } from '@jest/globals';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { createFakePrisma } from '../helpers/fakePrisma.js';

const fakePrisma = createFakePrisma();
jest.unstable_mockModule('../../src/config/prisma.js', () => ({ default: fakePrisma }));
const { default: app } = await import('../../src/app.js');

let mao;
let ada;
let admin;

const tokenFor = (id, role = 'CUSTOMER') => {
  fakePrisma._users.push({ id, role, tokenVersion: 0 });
  return `Bearer ${jwt.sign({ id, tokenVersion: 0 }, process.env.JWT_SECRET)}`;
};

const call = (method, url, auth, body) => request(app)[method](url).set('Authorization', auth).send(body);
const fillCart = () => call('post', '/api/cart', mao, { foodId: 'rice', quantity: 2 });
const placeOrder = () => call('post', '/api/orders', mao);
const setStatus = (id, status, auth = admin) =>
  call('patch', `/api/admin/orders/${id}/status`, auth, { status });

beforeEach(() => {
  const { _users, _foods, _carts, _cartItems, _orders } = fakePrisma;
  for (const list of [_users, _foods, _carts, _cartItems, _orders]) list.length = 0;
  _foods.push({ id: 'rice', name: 'Jollof Rice', price: 2500, isAvailable: true });
  mao = tokenFor('mao');
  ada = tokenFor('ada');
  admin = tokenFor('boss', 'ADMIN');
});

describe('placing an order', () => {
  it('rejects an empty cart', async () => {
    expect((await placeOrder()).status).toBe(400);
  });

  it('creates the order from the cart and empties the cart', async () => {
    await fillCart();
    const res = await placeOrder();

    expect(res.status).toBe(201);
    expect(res.body.data.order).toMatchObject({ status: 'PENDING', totalAmount: 5000 });
    expect(res.body.data.order.items[0]).toMatchObject({ foodName: 'Jollof Rice', quantity: 2 });
    expect((await call('get', '/api/cart', mao)).body.data.items).toEqual([]);
  });

  it('keeps the old price after the menu changes', async () => {
    await fillCart();
    const { id } = (await placeOrder()).body.data.order;
    fakePrisma._foods[0].price = 9999;

    const res = await call('get', `/api/orders/${id}`, mao);
    expect(res.body.data.order.items[0].unitPrice).toBe(2500);
  });

  it('refuses if a meal in the cart has sold out', async () => {
    await fillCart();
    fakePrisma._foods[0].isAvailable = false;

    expect((await placeOrder()).status).toBe(409);
    expect(fakePrisma._orders).toHaveLength(0);
  });
});

describe('viewing and updating orders', () => {
  let id;

  beforeEach(async () => {
    await fillCart();
    id = (await placeOrder()).body.data.order.id;
  });

  it("hides one customer's order from another", async () => {
    expect((await call('get', `/api/orders/${id}`, ada)).status).toBe(404);
    expect((await call('get', '/api/orders', ada)).body.meta.total).toBe(0);
  });

  it('lets only an admin see all orders', async () => {
    expect((await call('get', '/api/admin/orders', mao)).status).toBe(403);
    expect((await call('get', '/api/admin/orders', admin)).body.meta.total).toBe(1);
  });

  it('moves through the stages in order', async () => {
    for (const status of ['CONFIRMED', 'PREPARING', 'READY', 'COMPLETED']) {
      expect((await setStatus(id, status)).status).toBe(200);
    }
    expect((await setStatus(id, 'CANCELLED')).status).toBe(409);
  });

  it('rejects skipped stages, unknown statuses and customers', async () => {
    expect((await setStatus(id, 'COMPLETED')).status).toBe(409);
    expect((await setStatus(id, 'EATEN')).status).toBe(400);
    expect((await setStatus(id, 'CONFIRMED', mao)).status).toBe(403);
  });
});
