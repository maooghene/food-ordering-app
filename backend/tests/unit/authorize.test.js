import { jest } from '@jest/globals';
import authorize from '../../src/middleware/authorize.js';
import ApiError from '../../src/utils/ApiError.js';

const run = (middleware, req) => {
  const next = jest.fn();
  middleware(req, {}, next);
  return next;
};

describe('authorize', () => {
  it('lets a user through when their role is allowed', () => {
    const next = run(authorize('ADMIN'), { user: { role: 'ADMIN' } });

    expect(next).toHaveBeenCalledWith(); // called with no error
  });

  it('accepts any of several allowed roles', () => {
    const next = run(authorize('ADMIN', 'CUSTOMER'), { user: { role: 'CUSTOMER' } });

    expect(next).toHaveBeenCalledWith();
  });

  it('blocks a customer from an admin-only route with a 403', () => {
    const next = run(authorize('ADMIN'), { user: { role: 'CUSTOMER' } });

    const error = next.mock.calls[0][0];
    expect(error).toBeInstanceOf(ApiError);
    expect(error.statusCode).toBe(403);
  });

  it('fails loudly (not as a client error) if authenticate did not run first', () => {
    const next = run(authorize('ADMIN'), {});

    const error = next.mock.calls[0][0];
    expect(error).toBeInstanceOf(Error);
    expect(error).not.toBeInstanceOf(ApiError);
  });
});
