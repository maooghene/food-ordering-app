// Every successful response in the API has the same shape:
//   { success: true, message, data, meta? }
// `meta` is used for things like pagination.
const sendSuccess = (res, { statusCode = 200, message = 'Success', data = null, meta } = {}) => {
  const body = { success: true, message, data };
  if (meta) body.meta = meta;
  return res.status(statusCode).json(body);
};

module.exports = { sendSuccess };
