import { NextResponse } from 'next/server';
import { siteConfig } from '@/config/siteConfig';

export const SESSION_COOKIE_NAME = siteConfig.sessionCookieName || 'esip_lms_session';

const ALLOWED_ROLES = new Set(['Admin', 'Editor', 'Student']);
const encoder = new TextEncoder();
const decoder = new TextDecoder();

// CryptoKey cache (එකම secret එකට නැවත import නොකර වේගවත් කිරීමට)
let cachedSecret = null;
let cachedCryptoKey = null;

function getAuthSecret() {
  return process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET || '';
}

async function getHmacKey() {
  const secret = getAuthSecret();
  if (!secret || secret.length < 16) {
    return null;
  }
  if (cachedCryptoKey && cachedSecret === secret) {
    return cachedCryptoKey;
  }
  cachedCryptoKey = await globalThis.crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );
  cachedSecret = secret;
  return cachedCryptoKey;
}

function bytesToBase64Url(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlToBytes(base64Url) {
  let base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
  while (base64.length % 4 !== 0) {
    base64 += '=';
  }
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

// Constant-time string compare (Timing attack වැළැක්වීමට)
export function safeStringEqual(a, b) {
  const bytesA = encoder.encode(String(a ?? ''));
  const bytesB = encoder.encode(String(b ?? ''));
  let diff = bytesA.length ^ bytesB.length;
  const maxLen = Math.max(bytesA.length, bytesB.length);
  for (let i = 0; i < maxLen; i++) {
    diff |= (bytesA[i] || 0) ^ (bytesB[i] || 0);
  }
  return diff === 0;
}

export function isSecureRequest(req) {
  const forwardedProto = req?.headers?.get('x-forwarded-proto');
  if (forwardedProto) {
    return forwardedProto.split(',')[0].trim() === 'https';
  }
  if (req?.url) {
    return req.url.startsWith('https://');
  }
  return process.env.NODE_ENV === 'production';
}

export async function createSessionToken(payload, ttlSeconds = 60 * 60 * 24 * 7) {
  const key = await getHmacKey();
  if (!key) {
    throw new Error('NEXTAUTH_SECRET (or AUTH_SECRET) must be at least 16 characters in .env.local');
  }

  const now = Math.floor(Date.now() / 1000);
  const fullPayload = {
    sub: String(payload.sub || ''),
    sid: String(payload.sid || ''),
    role: payload.role,
    name: String(payload.name || ''),
    email: String(payload.email || ''),
    alYear: String(payload.alYear || ''),
    center: String(payload.center || ''),
    studentId: String(payload.studentId || ''),
    classTypes: Array.isArray(payload.classTypes) ? payload.classTypes.map(String) : [],
    iat: now,
    exp: now + ttlSeconds,
  };

  const payloadB64 = bytesToBase64Url(encoder.encode(JSON.stringify(fullPayload)));
  const dataToSign = encoder.encode(`v1.${payloadB64}`);
  const signatureBuffer = await globalThis.crypto.subtle.sign('HMAC', key, dataToSign);
  const sigB64 = bytesToBase64Url(new Uint8Array(signatureBuffer));

  return `v1.${payloadB64}.${sigB64}`;
}

export async function verifySessionToken(token) {
  if (typeof token !== 'string' || !token) return null;

  const key = await getHmacKey();
  if (!key) {
    console.error('Auth secret missing or shorter than 16 characters.');
    return null;
  }

  const parts = token.split('.');
  if (parts.length !== 3 || parts[0] !== 'v1') return null;

  try {
    const dataToVerify = encoder.encode(`v1.${parts[1]}`);
    const sigBytes = base64UrlToBytes(parts[2]);
    const isValid = await globalThis.crypto.subtle.verify('HMAC', key, sigBytes, dataToVerify);
    if (!isValid) return null;

    const payloadJson = decoder.decode(base64UrlToBytes(parts[1]));
    const payload = JSON.parse(payloadJson);

    const now = Math.floor(Date.now() / 1000);
    if (!payload || typeof payload.exp !== 'number' || payload.exp <= now) {
      return null;
    }
    if (!ALLOWED_ROLES.has(payload.role)) {
      return null;
    }

    return payload;
  } catch {
    return null;
  }
}

// Web Browser (HttpOnly Cookie) සහ Mobile App (Authorization: Bearer <token>) දෙකම verify කරයි
export async function getSessionFromRequest(req) {
  // 1. Mobile App (React Native / Expo)
  const authHeader = req?.headers?.get('authorization');
  if (authHeader) {
    const trimmed = authHeader.trim();
    const match = trimmed.match(/^bearer\s+(\S+)$/i);
    if (match) {
      return verifySessionToken(match[1]);
    }
    // වැරදි හෝ හිස් Bearer header එකක් එව්වා නම් cookie එකට fall back නොවීම
    if (trimmed.toLowerCase().startsWith('bearer')) {
      return null;
    }
  }

  // 2. Web Browser (HttpOnly Cookie)
  const cookieToken = req?.cookies?.get(SESSION_COOKIE_NAME)?.value;
  if (!cookieToken) return null;
  return verifySessionToken(cookieToken);
}

export function setSessionCookie(response, token, req, maxAgeSeconds = 60 * 60 * 24 * 7) {
  response.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: isSecureRequest(req),
    sameSite: 'lax',
    path: '/',
    maxAge: maxAgeSeconds,
  });
  return response;
}

export function clearSessionCookie(response, req) {
  response.cookies.set(SESSION_COOKIE_NAME, '', {
    httpOnly: true,
    secure: isSecureRequest(req),
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });
  return response;
}

// API routes ඇතුළත defense-in-depth authorization check කිරීමට
export async function requireRole(req, allowedRoles = ['Admin']) {
  const session = await getSessionFromRequest(req);
  if (!session) {
    return {
      session: null,
      errorResponse: NextResponse.json(
        { message: 'කරුණාකර පළමුව පද්ධතියට පිවිසෙන්න.' },
        { status: 401 }
      ),
    };
  }
  if (!allowedRoles.includes(session.role)) {
    return {
      session: null,
      errorResponse: NextResponse.json(
        { message: 'මෙම ක්‍රියාව සිදු කිරීමට ඔබට අවසර නොමැත.' },
        { status: 403 }
      ),
    };
  }
  return { session, errorResponse: null };
}