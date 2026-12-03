import { createHmac, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';

const COOKIE_NAME = 'mbg_admin';
const SESSION_TTL = 60 * 60 * 24 * 7;

function secret() {
  return process.env.ADMIN_PASSWORD;
}

export function passwordMatches(candidate: string) {
  const expected = secret();
  if (!expected) return false;
  const a = Buffer.from(candidate);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

function signature(value: string) {
  const key = secret();
  if (!key) throw new Error('ADMIN_PASSWORD is not configured');
  return createHmac('sha256', key).update(value).digest('hex');
}

export function createSessionToken() {
  const payload = `${Date.now() + SESSION_TTL * 1000}`;
  return `${payload}.${signature(payload)}`;
}

export function validSessionToken(token?: string) {
  if (!token || !secret()) return false;
  const [payload, supplied] = token.split('.');
  if (!payload || !supplied || Number(payload) < Date.now()) return false;
  const expected = signature(payload);
  const a = Buffer.from(supplied);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function isAdmin() {
  const jar = await cookies();
  return validSessionToken(jar.get(COOKIE_NAME)?.value);
}

export const sessionCookie = COOKIE_NAME;
export const sessionCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  path: '/',
  maxAge: SESSION_TTL,
};
