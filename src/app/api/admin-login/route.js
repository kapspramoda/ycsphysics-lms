import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { createSessionToken, safeStringEqual, setSessionCookie } from '@/lib/auth';
import { checkRateLimit, clearRateLimit, getClientIp, recordFailedAttempt } from '@/lib/rateLimit';

export const dynamic = 'force-dynamic';

const WINDOW_MS = 15 * 60 * 1000;
const MAX_ADMIN_FAILS = 5;
const MAX_IP_FAILS = 20;
const DUMMY_HASH = '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy';

export async function POST(req) {
  try {
    const body = await req.json().catch(() => null);
    const identifier = String(body?.email || body?.username || '').trim().toLowerCase();
    const password = typeof body?.password === 'string' ? body.password : '';

    if (!identifier || !password || identifier.length > 150 || password.length > 200) {
      return NextResponse.json({ message: 'ඊමේල් / පරිශීලක නාමය සහ මුරපදය ඇතුළත් කරන්න.' }, { status: 400 });
    }

    const ip = getClientIp(req);
    const accountKey = `admin-login:${ip}:${identifier}`;
    const ipKey = `admin-login-ip:${ip}`;

    const accountLimit = checkRateLimit(accountKey, MAX_ADMIN_FAILS, WINDOW_MS);
    const ipLimit = checkRateLimit(ipKey, MAX_IP_FAILS, WINDOW_MS);
    if (accountLimit.blocked || ipLimit.blocked) {
      const retryAfter = Math.max(accountLimit.retryAfterSeconds, ipLimit.retryAfterSeconds);
      return NextResponse.json(
        { message: 'වැරදි උත්සාහ කිරීම් වැඩි වී ඇත. කරුණාකර මිනිත්තු 15කින් නැවත උත්සාහ කරන්න.' },
        { status: 429, headers: { 'Retry-After': String(retryAfter) } }
      );
    }

    const adminEmail = (process.env.ADMIN_EMAIL || process.env.ADMIN_USERNAME || '').trim().toLowerCase();
    const adminHash = (process.env.ADMIN_PASSWORD_HASH || '').trim();
    const editorEmail = (process.env.EDITOR_EMAIL || process.env.EDITOR_USERNAME || '').trim().toLowerCase();
    const editorHash = (process.env.EDITOR_PASSWORD_HASH || '').trim();

    if (!adminEmail || !adminHash) {
      console.error('Missing ADMIN_EMAIL / ADMIN_PASSWORD_HASH in .env.local');
      return NextResponse.json({ message: 'Server auth configuration missing.' }, { status: 500 });
    }

    let matchedRole = null;
    let targetHash = DUMMY_HASH;

    if (safeStringEqual(identifier, adminEmail)) {
      matchedRole = 'Admin';
      targetHash = adminHash;
    } else if (editorEmail && editorHash && safeStringEqual(identifier, editorEmail)) {
      matchedRole = 'Editor';
      targetHash = editorHash;
    }

    const isPasswordValid = await bcrypt.compare(password, targetHash);

    if (!matchedRole || !isPasswordValid) {
      recordFailedAttempt(accountKey, WINDOW_MS);
      recordFailedAttempt(ipKey, WINDOW_MS);
      return NextResponse.json({ message: 'ඊමේල් ලිපිනය හෝ මුරපදය වැරදියි!' }, { status: 401 });
    }

    clearRateLimit(accountKey);

    const ttlSeconds = 60 * 60 * 24; // පැය 24
    const token = await createSessionToken(
      {
        sub: matchedRole.toLowerCase(),
        role: matchedRole,
        name: matchedRole,
        email: identifier,
      },
      ttlSeconds
    );

    const response = NextResponse.json(
      {
        message: 'සාර්ථකව ඇතුළු විය.',
        isAdmin: matchedRole === 'Admin',
        role: matchedRole,
        user: { name: matchedRole, email: identifier, role: matchedRole },
      },
      { status: 200, headers: { 'Cache-Control': 'no-store' } }
    );

    return setSessionCookie(response, token, req, ttlSeconds);
  } catch (error) {
    console.error('Admin Login Error:', error);
    return NextResponse.json({ message: 'දෝෂයක් මතු විය.' }, { status: 500 });
  }
}