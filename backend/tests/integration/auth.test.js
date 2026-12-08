import { jest } from '@jest/globals';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { createFakePrisma } from '../helpers/fakePrisma.js';

const fakePrisma = createFakePrisma();
jest.unstable_mockModule('../../src/config/prisma.js', () => ({ default: fakePrisma }));
const { default: app } = await import('../../src/app.js');

const validUser = { name: 'Mao Tester', email: 'mao@example.com', password: 'Passw0rdOK' };

const register = (body = validUser) => request(app).post('/api/auth/register').send(body);
const login = (body) => request(app).post('/api/auth/login').send(body);

beforeEach(() => {
  fakePrisma._users.length = 0; // start every test with an empty database
});

describe('POST /api/auth/register', () => {
  it('creates a customer and returns the user and a token', async () => {
    const res = await register();

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user).toMatchObject({
      name: 'Mao Tester',
      email: 'mao@example.com',
      role: 'CUSTOMER',
    });
    expect(typeof res.body.data.token).toBe('string');
  });

  it('never returns the password or its hash', async () => {
    const res = await register();

    expect(res.body.data.user.password).toBeUndefined();
    expect(JSON.stringify(res.body)).not.toContain('Passw0rdOK');
    expect(JSON.stringify(res.body)).not.toContain('$2');
  });

  it('stores a bcrypt hash, not the plain password', async () => {
    await register();

    const stored = fakePrisma._users[0].password;
    expect(stored).not.toBe(validUser.password);
    expect(stored.startsWith('$2')).toBe(true);
    expect(await bcrypt.compare(validUser.password, stored)).toBe(true);
  });

  it('ignores a client-supplied role, so nobody can register as ADMIN', async () => {
    const res = await register({ ...validUser, role: 'ADMIN' });

    expect(res.status).toBe(201);
    expect(res.body.data.user.role).toBe('CUSTOMER');
    expect(fakePrisma._users[0].role).toBe('CUSTOMER');
  });

  it('normalises the email (trim + lowercase)', async () => {
    const res = await register({ ...validUser, email: '  Mao@Example.COM ' });

    expect(res.status).toBe(201);
    expect(res.body.data.user.email).toBe('mao@example.com');
  });

  it('rejects a duplicate email with 409, even if the case differs', async () => {
    await register();
    const res = await register({ ...validUser, email: 'MAO@example.com' });

    expect(res.status).toBe(409);
    expect(res.body).toEqual({
      success: false,
      message: 'An account with this email already exists',
    });
  });

  it('returns 400 listing every invalid field', async () => {
    const res = await register({ name: 'M', email: 'not-an-email', password: 'short' });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Validation failed');
    const fields = res.body.errors.map((e) => e.field);
    expect(fields).toEqual(expect.arrayContaining(['name', 'email', 'password']));
  });

  it('requires the password to contain a letter and a number', async () => {
    const noNumber = await register({ ...validUser, password: 'onlyletters' });
    const noLetter = await register({ ...validUser, password: '12345678' });

    expect(noNumber.status).toBe(400);
    expect(noLetter.status).toBe(400);
  });

  it('returns 400 when the body is empty', async () => {
    const res = await request(app).post('/api/auth/register');

    expect(res.status).toBe(400);
    expect(res.body.errors.length).toBeGreaterThanOrEqual(3);
  });
});

describe('POST /api/auth/login', () => {
  beforeEach(async () => {
    await register();
  });

  it('returns the user and a valid token for correct credentials', async () => {
    const res = await login({ email: validUser.email, password: validUser.password });

    expect(res.status).toBe(200);
    expect(res.body.data.user.email).toBe(validUser.email);
    expect(res.body.data.user.password).toBeUndefined();

    const payload = jwt.verify(res.body.data.token, process.env.JWT_SECRET);
    expect(payload.id).toBe(res.body.data.user.id);
    expect(payload.exp).toBeGreaterThan(payload.iat);
  });

  it('accepts the email in a different case', async () => {
    const res = await login({ email: 'MAO@EXAMPLE.COM', password: validUser.password });

    expect(res.status).toBe(200);
  });

  it('gives the SAME 401 message for a wrong password and an unknown email', async () => {
    const wrongPassword = await login({ email: validUser.email, password: 'WrongPass123' });
    const unknownEmail = await login({ email: 'nobody@example.com', password: 'Passw0rdOK' });

    expect(wrongPassword.status).toBe(401);
    expect(unknownEmail.status).toBe(401);
    expect(wrongPassword.body.message).toBe('Invalid email or password');
    expect(unknownEmail.body.message).toBe(wrongPassword.body.message);
  });

  it('returns 400 when fields are missing', async () => {
    const res = await login({});

    expect(res.status).toBe(400);
    expect(res.body.errors.map((e) => e.field)).toEqual(
      expect.arrayContaining(['email', 'password']),
    );
  });
});

describe('GET /api/auth/me (authenticate middleware)', () => {
  let token;
  let userId;

  beforeEach(async () => {
    const res = await register();
    token = res.body.data.token;
    userId = res.body.data.user.id;
  });

  it('returns the current user for a valid token', async () => {
    const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.user).toMatchObject({ id: userId, email: validUser.email });
    expect(res.body.data.user.password).toBeUndefined();
  });

  it('returns 401 when there is no Authorization header', async () => {
    const res = await request(app).get('/api/auth/me');

    expect(res.status).toBe(401);
    expect(res.body.message).toBe('Authentication token is missing');
  });

  it('returns 401 when the scheme is not Bearer', async () => {
    const res = await request(app).get('/api/auth/me').set('Authorization', `Basic ${token}`);

    expect(res.status).toBe(401);
  });

  it('returns 401 for a malformed token', async () => {
    const res = await request(app).get('/api/auth/me').set('Authorization', 'Bearer garbage');

    expect(res.status).toBe(401);
    expect(res.body.message).toBe('Invalid token');
  });

  it('returns 401 for a token signed with a different secret', async () => {
    const forged = jwt.sign({ id: userId }, 'some-other-secret-entirely');
    const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${forged}`);

    expect(res.status).toBe(401);
    expect(res.body.message).toBe('Invalid token');
  });

  it('returns 401 for an expired token', async () => {
    const expired = jwt.sign({ id: userId }, process.env.JWT_SECRET, { expiresIn: -10 });
    const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${expired}`);

    expect(res.status).toBe(401);
    expect(res.body.message).toBe('Token has expired');
  });

  it('rejects a token that uses a different algorithm (alg: none)', async () => {
    const unsigned = jwt.sign({ id: userId }, '', { algorithm: 'none' });
    const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${unsigned}`);

    expect(res.status).toBe(401);
  });

  it('returns 401 when the user behind a valid token no longer exists', async () => {
    fakePrisma._users.length = 0;
    const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(401);
    expect(res.body.message).toBe('The account for this token no longer exists');
  });
});

describe('POST /api/auth/logout', () => {
  const bearer = (token) => ({ Authorization: `Bearer ${token}` });
  const logout = (token) => request(app).post('/api/auth/logout').set(bearer(token));
  const me = (token) => request(app).get('/api/auth/me').set(bearer(token));

  it('stops the old token from working', async () => {
    const { token } = (await register()).body.data;

    expect((await logout(token)).status).toBe(200);
    expect((await me(token)).status).toBe(401);
  });

  it('lets the user log in again with a new working token', async () => {
    const { token } = (await register()).body.data;
    await logout(token);
    const res = await login({ email: validUser.email, password: validUser.password });

    expect((await me(res.body.data.token)).status).toBe(200);
  });

  it('returns 401 without a token', async () => {
    const res = await request(app).post('/api/auth/logout');

    expect(res.status).toBe(401);
  });
});
