import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import type { MemberSession } from './types';

const COOKIE_NAME = 'hotel_member_session';
const SECRET = process.env.MEMBER_SESSION_SECRET || process.env.STAFF_SESSION_SECRET || 'baan-saengtawan-member-secret-2026';

function signPayload(payloadB64: string): string {
  return crypto.createHmac('sha256', SECRET).update(payloadB64).digest('base64url');
}

export function createMemberSessionToken(session: MemberSession): string {
  const payload = {
    ...session,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 30, // 30 days
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = signPayload(payloadB64);
  return `${payloadB64}.${sig}`;
}

export function verifyMemberSessionToken(token: string | undefined): MemberSession | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payloadB64, sig] = parts;
  const expected = signPayload(payloadB64);
  if (sig.length !== expected.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf-8'));
    if (!parsed.exp || Date.now() > parsed.exp) return null;
    return {
      id: parsed.id,
      member_code: parsed.member_code,
      full_name: parsed.full_name,
      phone: parsed.phone,
      tier: parsed.tier,
    };
  } catch {
    return null;
  }
}

export async function getMemberSession(): Promise<MemberSession | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  return verifyMemberSessionToken(token);
}

export async function setMemberSessionCookie(session: MemberSession): Promise<void> {
  const cookieStore = await cookies();
  const token = createMemberSessionToken(session);
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function clearMemberSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
}
