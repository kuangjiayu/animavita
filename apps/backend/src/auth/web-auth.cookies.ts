import type { Response } from 'express';
import { randomBytes } from 'crypto';

export const WEB_SESSION_COOKIE = 'animavita_session';
export const WEB_REFRESH_COOKIE = 'animavita_refresh';
export const WEB_CSRF_COOKIE = 'animavita_csrf';
export const WEB_CSRF_HEADER = 'x-csrf-token';

const AUTH_COOKIE_PATH = '/api/v1/auth';
const CSRF_COOKIE_PATH = '/';
const DEFAULT_REFRESH_TTL_SECONDS = 14 * 24 * 60 * 60;

export function parseDurationToSeconds(input?: string): number {
  const match = (input ?? '').trim().match(/^(\d+)([smhd])$/);

  if (!match) return DEFAULT_REFRESH_TTL_SECONDS;

  const multipliers: Record<string, number> = {
    s: 1,
    m: 60,
    h: 3600,
    d: 86400,
  };

  return Number(match[1]) * multipliers[match[2]];
}

export function refreshCookieMaxAgeMs(): number {
  return (
    parseDurationToSeconds(process.env.JWT_REFRESH_TOKEN_EXPIRATION) * 1000
  );
}

function cookieOptions(httpOnly: boolean, path: string) {
  return {
    httpOnly,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    path,
    maxAge: refreshCookieMaxAgeMs(),
  };
}

export function setWebSessionCookies(
  res: Response,
  sessionId: string,
  refreshToken: string,
): void {
  res.cookie(
    WEB_SESSION_COOKIE,
    sessionId,
    cookieOptions(true, AUTH_COOKIE_PATH),
  );
  res.cookie(
    WEB_REFRESH_COOKIE,
    refreshToken,
    cookieOptions(true, AUTH_COOKIE_PATH),
  );
}

export function setWebCsrfCookie(res: Response): void {
  const csrfToken = randomBytes(32).toString('hex');
  res.cookie(
    WEB_CSRF_COOKIE,
    csrfToken,
    cookieOptions(false, CSRF_COOKIE_PATH),
  );
}

export function clearWebSessionCookies(res: Response): void {
  res.clearCookie(WEB_SESSION_COOKIE, {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    path: AUTH_COOKIE_PATH,
  });
  res.clearCookie(WEB_REFRESH_COOKIE, {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    path: AUTH_COOKIE_PATH,
  });
  res.clearCookie(WEB_CSRF_COOKIE, {
    httpOnly: false,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    path: CSRF_COOKIE_PATH,
  });
}
