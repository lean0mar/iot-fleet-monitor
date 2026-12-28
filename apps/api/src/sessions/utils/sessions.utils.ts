import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { parseCookie } from 'cookie';
import { SESSION_COOKIE, SESSION_TOKEN_BYTES } from '../constants/sessions.constants.js';
import type { Credentials } from '../types/sessions.types.js';

const digest = (value: string): Buffer => createHash('sha256').update(value).digest();

const isSameText = (candidate: string, expected: string): boolean =>
  timingSafeEqual(digest(candidate), digest(expected));

export const createSessionToken = (): string => randomBytes(SESSION_TOKEN_BYTES).toString('base64url');

export const hashSessionToken = (token: string): string => digest(token).toString('hex');

export const matchesCredentials = (candidate: Credentials, expected: Credentials): boolean => {
  const isUsernameRight = isSameText(candidate.username, expected.username);
  const isPasswordRight = isSameText(candidate.password, expected.password);
  return isUsernameRight && isPasswordRight;
};

export const readSessionToken = (cookieHeader: string | undefined): string | null =>
  (cookieHeader && parseCookie(cookieHeader)[SESSION_COOKIE]) || null;
