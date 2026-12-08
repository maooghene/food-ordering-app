// One shape for every response, so the client never has to guess:
//   success: { success: true,  message, data, meta? }
//   error:   { success: false, message, errors? }

export const sendSuccess = (res, { statusCode = 200, message, data = null, meta } = {}) => {
  const body = { success: true, message, data };
  if (meta) body.meta = meta;
  return res.status(statusCode).json(body);
};

export const sendError = (res, { statusCode = 500, message, errors } = {}) => {
  const body = { success: false, message };
  if (errors) body.errors = errors;
  return res.status(statusCode).json(body);
};
