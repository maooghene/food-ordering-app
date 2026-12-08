import { jest } from '@jest/globals';
import adminAuth from '../../src/middleware/adminAuth.js';

const run = (req) => {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  const next = jest.fn();
  adminAuth(req, res, next);
  return { res, next };
};

describe('adminAuth', () => {
  it('lets an admin through', () => {
    const { next } = run({ user: { role: 'ADMIN' } });
    expect(next).toHaveBeenCalled();
  });

  it('blocks a customer with 403', () => {
    const { res, next } = run({ user: { role: 'CUSTOMER' } });
    expect(res.status).toHaveBeenCalledWith(403);
    expect(next).not.toHaveBeenCalled();
  });

  it('blocks a request with no user', () => {
    const { res, next } = run({});
    expect(res.status).toHaveBeenCalledWith(403);
    expect(next).not.toHaveBeenCalled();
  });
});
