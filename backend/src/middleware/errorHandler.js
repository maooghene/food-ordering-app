// The ONE place where errors become HTTP responses. Controllers and services
// just throw; this converts whatever was thrown into a consistent JSON reply:
//   { success: false, message, errors? }
const { ZodError } = require('zod');
const ApiError = require('../utils/ApiError');
const env = require('../config/env');

// Turn any thrown value into { statusCode, message, details }.
// Prisma and JWT errors are recognised by name/code rather than imported, so
// this file does not depend on the generated Prisma client.
function normalizeError(err) {
  if (err instanceof ApiError) {
    return { statusCode: err.statusCode, message: err.message, details: err.details };
  }

  // Invalid request body (Zod validation)
  if (err instanceof ZodError) {
    return {
      statusCode: 400,
      message: 'Validation failed',
      details: err.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      })),
    };
  }

  // Malformed JSON or oversized body, raised by express.json()
  if (err.type === 'entity.parse.failed') {
    return { statusCode: 400, message: 'Invalid JSON in request body' };
  }
  if (err.type === 'entity.too.large') {
    return { statusCode: 413, message: 'Request body is too large' };
  }

  // Known database errors from Prisma
  if (err.name === 'PrismaClientKnownRequestError') {
    if (err.code === 'P2002') {
      const target = Array.isArray(err.meta?.target) ? err.meta.target.join(', ') : err.meta?.target;
      return {
        statusCode: 409,
        message: target ? `A record with this ${target} already exists` : 'Duplicate value',
      };
    }
    if (err.code === 'P2025') {
      return { statusCode: 404, message: 'Record not found' };
    }
    if (err.code === 'P2003') {
      return { statusCode: 400, message: 'A related record does not exist' };
    }
  }

  // JWT errors from jsonwebtoken
  if (err.name === 'TokenExpiredError') {
    return { statusCode: 401, message: 'Token has expired' };
  }
  if (err.name === 'JsonWebTokenError' || err.name === 'NotBeforeError') {
    return { statusCode: 401, message: 'Invalid token' };
  }

  // Anything else is an unexpected bug. Never leak its message to the client.
  return { statusCode: 500, message: 'Internal server error' };
}

// Express recognises an error handler by its four arguments, so `next` must stay.
// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  const { statusCode, message, details } = normalizeError(err);

  if (statusCode >= 500 && !env.isTest) {
    console.error(err); // full detail goes to the server log, not to the client
  }

  const body = { success: false, message };
  if (details) body.errors = details;
  if (statusCode >= 500 && env.isDevelopment) body.stack = err.stack;

  return res.status(statusCode).json(body);
};

module.exports = errorHandler;
