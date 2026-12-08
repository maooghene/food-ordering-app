import { jest } from '@jest/globals';
import { z } from 'zod';
import validate from '../../src/middleware/validate.js';
import AppError from '../../src/utils/AppError.js';

const schema = { body: z.object({ name: z.string().trim().min(2, 'Too short') }), params: z.object({ id: z.string() }) };

const run = (req) => {
  const next = jest.fn();
  validate(schema)(req, {}, next);
  return next;
};

describe('validate middleware', () => {
  it('stores clean values in req.validated and calls next with no error', () => {
    const req = { body: { name: '  Mao  ', junk: true }, params: { id: '1' } };
    const next = run(req);

    expect(next).toHaveBeenCalledWith();
    expect(req.validated.body).toEqual({ name: 'Mao' });
  });

  it('passes an AppError with every problem to next', () => {
    const next = run({ body: { name: 'M' }, params: {} });
    const error = next.mock.calls[0][0];

    expect(error).toBeInstanceOf(AppError);
    expect(error.statusCode).toBe(400);
    expect(error.errors.map((e) => e.field)).toEqual(['id', 'name']);
  });

  it('copes with a missing body', () => {
    const next = run({ params: { id: '1' } });
    expect(next.mock.calls[0][0].errors[0].field).toBe('name');
  });
});

describe('validate middleware (one message per field)', () => {
  it('does not repeat a field that breaks several rules', () => {
    const multi = { body: z.object({ password: z.string().min(8, 'Too short').regex(/\d/, 'Needs a number') }) };
    const next = jest.fn();
    validate(multi)({ body: { password: 'abc' } }, {}, next);

    expect(next.mock.calls[0][0].errors).toEqual([{ field: 'password', message: 'Too short' }]);
  });
});
