import type { CookieOptions, RequestHandler, Response } from 'express';
import { env } from '../config/env.js';
import { SESSION_COOKIE } from '../middlewares/auth.js';
import * as authService from '../services/authService.js';

const cookieOptions: CookieOptions = {
  httpOnly: true,
  sameSite: 'lax',
  secure: env.NODE_ENV === 'production',
  path: '/',
};

function setSessionCookie(res: Response, { token, expires }: { token: string; expires: Date }) {
  res.cookie(SESSION_COOKIE, token, { ...cookieOptions, expires });
}

export const login: RequestHandler = async (req, res) => {
  const { user, session } = await authService.login(req.body);
  setSessionCookie(res, session);
  res.json({ data: user });
};

export const logout: RequestHandler = (_req, res) => {
  res.clearCookie(SESSION_COOKIE, cookieOptions).status(204).end();
};

export const me: RequestHandler = async (req, res) => {
  res.json({ data: await authService.getProfile(req.user!.id) });
};

export const updateProfile: RequestHandler = async (req, res) => {
  res.json({ data: await authService.updateProfile(req.user!.id, req.body) });
};

export const changePassword: RequestHandler = async (req, res) => {
  setSessionCookie(res, await authService.changePassword(req.user!.id, req.body));
  res.status(204).end();
};
