import { NextRequest, NextResponse } from 'next/server';
import { createSessionToken, passwordMatches, sessionCookie, sessionCookieOptions } from '@/lib/auth';

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  if (!body || typeof body.password !== 'string' || !passwordMatches(body.password)) {
    return NextResponse.json({ error: 'Incorrect password' }, { status: 401 });
  }
  const response = NextResponse.json({ ok: true });
  response.cookies.set(sessionCookie, createSessionToken(), sessionCookieOptions);
  return response;
}

export async function DELETE() {
  const response = NextResponse.json({ ok: true });
  response.cookies.set(sessionCookie, '', { ...sessionCookieOptions, maxAge: 0 });
  return response;
}
