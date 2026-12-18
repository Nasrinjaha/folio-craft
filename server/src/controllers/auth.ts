// Admin auth controllers (docs/api.md#auth-routes). `validate` has already parsed req.body;
// `requireAdmin` has set req.owner on the protected routes.
import type { Request, Response } from 'express';

import type { ApiSuccess, AuthResult, ChangePasswordInput, LoginInput } from '@my-portfolio/shared';

import { AppError } from '../lib/app-error.js';
import {
  clearAuthCookies,
  readCookie,
  REFRESH_COOKIE,
  setAuthCookies,
} from '../lib/auth-cookies.js';
import { changePassword, getAuthOwner, login, logout, refresh } from '../services/auth.js';

function requireOwner(req: Request): { id: number; sessionId: number } {
  // requireAdmin always runs first; this guards against a route wired without it.
  if (!req.owner) throw new AppError(401, 'UNAUTHORIZED', 'Please log in');
  return req.owner;
}

export async function postLogin(
  req: Request,
  res: Response<ApiSuccess<AuthResult>>,
): Promise<void> {
  const { password } = req.body as LoginInput;
  const { owner, tokens } = await login(password, {
    ipAddress: req.ip ?? null,
    userAgent: req.get('user-agent') ?? null,
  });
  setAuthCookies(res, tokens);
  res.status(200).json({ success: true, data: { owner } });
}

export async function postRefresh(
  req: Request,
  res: Response<ApiSuccess<AuthResult>>,
): Promise<void> {
  try {
    const { owner, tokens } = await refresh(readCookie(req.cookies, REFRESH_COOKIE));
    setAuthCookies(res, tokens);
    res.status(200).json({ success: true, data: { owner } });
  } catch (error) {
    // A refused refresh leaves nothing usable behind.
    clearAuthCookies(res);
    throw error;
  }
}

export async function postLogout(
  req: Request,
  res: Response<ApiSuccess<{ loggedOut: true }>>,
): Promise<void> {
  await logout(requireOwner(req).sessionId);
  clearAuthCookies(res);
  res.status(200).json({ success: true, data: { loggedOut: true } });
}

export async function getMe(req: Request, res: Response<ApiSuccess<AuthResult>>): Promise<void> {
  const owner = await getAuthOwner(requireOwner(req).id);
  res.status(200).json({ success: true, data: { owner } });
}

export async function putPassword(
  req: Request,
  res: Response<ApiSuccess<{ passwordChanged: true }>>,
): Promise<void> {
  const { id, sessionId } = requireOwner(req);
  const { currentPassword, newPassword } = req.body as ChangePasswordInput;
  await changePassword(id, sessionId, currentPassword, newPassword);
  res.status(200).json({ success: true, data: { passwordChanged: true } });
}
