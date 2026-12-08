// Controllers handle HTTP only: read the request, call the service, send the
// response. Express 5 forwards errors from async handlers automatically, so
// there is no try/catch here.
import * as authService from '../services/auth.service.js';
import { sendSuccess } from '../utils/response.js';

export const register = async (req, res) => {
  const data = await authService.register(req.body);
  sendSuccess(res, { statusCode: 201, message: 'Account created successfully', data });
};

export const login = async (req, res) => {
  const data = await authService.login(req.body);
  sendSuccess(res, { message: 'Login successful', data });
};

// req.user was loaded by the authenticate middleware.
export const me = async (req, res) => {
  sendSuccess(res, { message: 'Profile retrieved', data: { user: req.user } });
};
