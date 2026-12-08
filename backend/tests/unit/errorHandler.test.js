import { jest } from '@jest/globals';
import errorHandler from '../../src/middleware/errorHandler.js';

const run = (err) => {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  errorHandler(err, {}, res, jest.fn());
  return res;
};

describe('errorHandler', () => {
  it('returns 500 for unknown errors and never leaks their message', () => {
    const log = jest.spyOn(console, 'error').mockImplementation(() => {});
    const res = run(new Error('database password is hunter2'));

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({ success: false, message: 'Internal server error' });
    log.mockRestore();
  });
});
