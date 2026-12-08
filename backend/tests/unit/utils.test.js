import AppError from '../../src/utils/AppError.js';
import { toKobo, fromKobo } from '../../src/utils/money.js';
import { getPagination, buildMeta } from '../../src/utils/pagination.js';
import { sendSuccess, sendError } from '../../src/utils/apiResponse.js';
import { createToken, verifyToken } from '../../src/utils/token.js';
import { ORDER_TRANSITIONS } from '../../src/utils/constants.js';
import { jest } from '@jest/globals';

const fakeRes = () => {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
};

describe('money', () => {
  it('avoids floating point errors by working in kobo', () => {
    expect(toKobo(2500.1)).toBe(250010);
    expect(fromKobo(toKobo(0.1) + toKobo(0.2))).toBe(0.3);
  });
});

describe('pagination', () => {
  it('works out skip and take', () => {
    expect(getPagination({ page: 3, limit: 10 })).toEqual({ page: 3, limit: 10, skip: 20, take: 10 });
  });

  it('builds the meta block', () => {
    expect(buildMeta({ page: 1, limit: 10 }, 25)).toEqual({ page: 1, limit: 10, total: 25, totalPages: 3 });
  });
});

describe('apiResponse', () => {
  it('sends the success shape, with meta only when given', () => {
    const res = fakeRes();
    sendSuccess(res, { statusCode: 201, message: 'Done', data: { a: 1 }, meta: { page: 1 } });
    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json).toHaveBeenCalledWith({ success: true, message: 'Done', data: { a: 1 }, meta: { page: 1 } });

    const plain = fakeRes();
    sendSuccess(plain, { message: 'Ok' });
    expect(plain.json).toHaveBeenCalledWith({ success: true, message: 'Ok', data: null });
  });

  it('sends the error shape', () => {
    const res = fakeRes();
    sendError(res, { statusCode: 400, message: 'Bad', errors: [{ field: 'x', message: 'y' }] });
    expect(res.json).toHaveBeenCalledWith({ success: false, message: 'Bad', errors: [{ field: 'x', message: 'y' }] });
  });
});

describe('token', () => {
  it('round-trips the id and token version', () => {
    expect(verifyToken(createToken('u1', 3))).toMatchObject({ id: 'u1', tokenVersion: 3 });
  });
});

describe('AppError', () => {
  it('carries a status code', () => {
    const error = new AppError(404, 'Nope');
    expect(error).toBeInstanceOf(Error);
    expect(error.statusCode).toBe(404);
  });
});

describe('order transitions', () => {
  it('finished orders cannot move', () => {
    expect(ORDER_TRANSITIONS.COMPLETED).toEqual([]);
    expect(ORDER_TRANSITIONS.CANCELLED).toEqual([]);
  });
});
