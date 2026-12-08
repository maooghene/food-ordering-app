import { jest } from '@jest/globals'; // in ES modules, `jest` must be imported
import { z } from 'zod';
import ApiError from '../../src/utils/ApiError.js';
import errorHandler from '../../src/middleware/errorHandler.js';

// A minimal fake Express response that records what the handler does.
const mockRes = () => {
  const res = { headersSent: false };
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
};

const run = (err, res = mockRes()) => {
  const next = jest.fn();
  errorHandler(err, {}, res, next);
  return { res, next };
};

describe('errorHandler', () => {
  it('uses the status and message of an ApiError', () => {
    const { res } = run(ApiError.forbidden('Admins only'));

    expect(res.status).toHaveBeenCalledWith(403);
    expect(res.json).toHaveBeenCalledWith({ success: false, message: 'Admins only' });
  });

  it('includes details when an ApiError has them', () => {
    const { res } = run(ApiError.badRequest('Cart is empty', [{ field: 'cart' }]));

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: 'Cart is empty',
      errors: [{ field: 'cart' }],
    });
  });

  it('turns a ZodError into a 400 listing each invalid field', () => {
    const schema = z.object({ name: z.string() });
    const { error } = schema.safeParse({});
    const { res } = run(error);

    expect(res.status).toHaveBeenCalledWith(400);
    const body = res.json.mock.calls[0][0];
    expect(body.message).toBe('Validation failed');
    expect(body.errors[0].field).toBe('name');
  });

  it('maps Prisma unique-constraint errors (P2002) to 409', () => {
    const err = Object.assign(new Error('unique'), {
      name: 'PrismaClientKnownRequestError',
      code: 'P2002',
      meta: { target: ['email'] },
    });
    const { res } = run(err);

    expect(res.status).toHaveBeenCalledWith(409);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: 'A record with this email already exists',
    });
  });

  it('maps Prisma record-not-found errors (P2025) to 404', () => {
    const err = Object.assign(new Error('missing'), {
      name: 'PrismaClientKnownRequestError',
      code: 'P2025',
    });
    const { res } = run(err);

    expect(res.status).toHaveBeenCalledWith(404);
  });

  it('maps JWT errors to 401', () => {
    const expired = run(Object.assign(new Error('x'), { name: 'TokenExpiredError' }));
    const invalid = run(Object.assign(new Error('x'), { name: 'JsonWebTokenError' }));

    expect(expired.res.status).toHaveBeenCalledWith(401);
    expect(expired.res.json.mock.calls[0][0].message).toBe('Token has expired');
    expect(invalid.res.status).toHaveBeenCalledWith(401);
    expect(invalid.res.json.mock.calls[0][0].message).toBe('Invalid token');
  });

  it('returns 500 for unknown errors and never leaks their message', () => {
    const { res } = run(new Error('database password is hunter2'));

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({ success: false, message: 'Internal server error' });
  });

  it('passes the error on if the response was already sent', () => {
    const res = mockRes();
    res.headersSent = true;
    const err = new Error('late');
    const { next } = run(err, res);

    expect(next).toHaveBeenCalledWith(err);
    expect(res.status).not.toHaveBeenCalled();
  });
});
