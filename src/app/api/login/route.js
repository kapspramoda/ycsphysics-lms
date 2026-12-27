import { NextResponse } from 'next/server';
import crypto from 'crypto';
import connectToDatabase from '@/lib/mongodb';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { createSessionToken, safeStringEqual, setSessionCookie } from '@/lib/auth';
import { checkRateLimit, clearRateLimit, getClientIp, recordFailedAttempt } from '@/lib/rateLimit';

export const dynamic = 'force-dynamic';

const UserSchema = new mongoose.Schema({
  name: String,
  nic: { type: String, default: '' },
  studentId: { type: String, default: '' },
  username: { type: String },
  email: { type: String },
  password: String,
  alYear: String,
  center: { type: String, default: 'Online' },
  classTypes: { type: [String] },
  status: { type: String, default: 'Active' },
  role: { type: String, default: 'Student' },
  activeSessionId: { type: String, default: '' },
}, { strict: false });

const User = mongoose.models.User || mongoose.model('User', UserSchema);

const WINDOW_MS = 15 * 60 * 1000;
const MAX_ADMIN_FAILS = 5;
const MAX_ADMIN_IP_FAILS = 20;
const MAX_USER_FAILS = 10;
const MAX_IP_FAILS = 60;

// Timing attack වැළැක්වීමට
const DUMMY_HASH = '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy';

const isValidBcryptHash = (value) =>
  typeof value === 'string' &&
  (value.startsWith('$2a$') || value.startsWith('$2b$')) &&
  value.length === 60;

export async function POST(req) {
  try {
    const body = await req.json().catch(() => null);
    const rawIdentifier =
      typeof body?.username === 'string'
        ? body.username
        : typeof body?.email === 'string'
        ? body.email
        : '';
    const rawPassword = typeof body?.password === 'string' ? body.password : '';

    const cleanUsername = rawIdentifier.trim();
    const lowerIdentifier = cleanUsername.toLowerCase();

    if (!cleanUsername || !rawPassword || cleanUsername.length > 150 || rawPassword.length > 200) {
      return NextResponse.json(
        { message: 'වලංගු WhatsApp අංකයක් / පරිශීලක නාමයක් සහ මුරපදයක් ඇතුළත් කරන්න.' },
        { status: 400 }
      );
    }

    const ip = getClientIp(req);
    const clientType = String(req.headers.get('x-client-type') || '').trim().toLowerCase();
    const isMobileClient = clientType === 'mobile';

    // === 1. Admin / Editor Login Check (.env.local මගින් — DB query නැත) ===
    const adminEmail = (process.env.ADMIN_EMAIL || process.env.ADMIN_USERNAME || '').trim().toLowerCase();
    const editorEmail = (process.env.EDITOR_EMAIL || process.env.EDITOR_USERNAME || '').trim().toLowerCase();

    const decodeHashEnv = (b64Key, rawKey) => {
      const b64Val = String(process.env[b64Key] || '').trim();
      if (b64Val) {
        try {
          return Buffer.from(b64Val, 'base64').toString('utf8').trim();
        } catch {
          return '';
        }
      }
      return String(process.env[rawKey] || '').trim().replace(/\\\$/g, '$');
    };

    const adminHash = decodeHashEnv('ADMIN_PASSWORD_HASH_B64', 'ADMIN_PASSWORD_HASH');
    const editorHash = decodeHashEnv('EDITOR_PASSWORD_HASH_B64', 'EDITOR_PASSWORD_HASH');
    let staffRole = null;
    let staffHash = '';

    if (adminEmail && safeStringEqual(lowerIdentifier, adminEmail)) {
      staffRole = 'Admin';
      staffHash = adminHash;
    } else if (editorEmail && safeStringEqual(lowerIdentifier, editorEmail)) {
      staffRole = 'Editor';
      staffHash = editorHash;
    }

    if (staffRole) {
      const adminAccountKey = `admin-login:${ip}:${lowerIdentifier}`;
      const adminIpKey = `admin-login-ip:${ip}`;

      const accountLimit = checkRateLimit(adminAccountKey, MAX_ADMIN_FAILS, WINDOW_MS);
      const ipLimit = checkRateLimit(adminIpKey, MAX_ADMIN_IP_FAILS, WINDOW_MS);
      if (accountLimit.blocked || ipLimit.blocked) {
        const retryAfter = Math.max(accountLimit.retryAfterSeconds, ipLimit.retryAfterSeconds);
        return NextResponse.json(
          { message: 'වැරදි උත්සාහ කිරීම් වැඩි වී ඇත. කරුණාකර මිනිත්තු 15කින් නැවත උත්සාහ කරන්න.' },
          { status: 429, headers: { 'Retry-After': String(retryAfter) } }
        );
      }

      if (!isValidBcryptHash(staffHash)) {
        const envKey = staffRole === 'Admin' ? 'ADMIN_PASSWORD_HASH' : 'EDITOR_PASSWORD_HASH';
        console.error(
          `${envKey} is missing or malformed (length: ${staffHash.length}). Escape every $ as \\$ in .env.local and restart the server.`
        );
        return NextResponse.json(
          {
            message:
              process.env.NODE_ENV !== 'production'
                ? `${envKey} ආකෘතිය වැරදියි (length: ${staffHash.length}). .env.local එකේ හැම $ එකක්ම \\$ ලෙස දමා npm run dev restart කරන්න.`
                : 'Server auth configuration error.',
          },
          { status: 500 }
        );
      }

      const isStaffPasswordValid = await bcrypt.compare(rawPassword, staffHash);
      if (!isStaffPasswordValid) {
        recordFailedAttempt(adminAccountKey, WINDOW_MS);
        recordFailedAttempt(adminIpKey, WINDOW_MS);
        return NextResponse.json(
          { message: 'පරිශීලක නාමය හෝ මුරපදය වැරදියි!' },
          { status: 401 }
        );
      }

      clearRateLimit(adminAccountKey);

      const ttlSeconds = 60 * 60 * 24;
      const expiresAt = Math.floor(Date.now() / 1000) + ttlSeconds;
      const safeStaff = {
        name: staffRole,
        username: lowerIdentifier,
        email: lowerIdentifier,
        role: staffRole,
      };

      const token = await createSessionToken(
        { sub: staffRole.toLowerCase(), ...safeStaff },
        ttlSeconds
      );

      const response = NextResponse.json(
        {
          message: 'සාර්ථකව ඇතුළු විය.',
          role: staffRole,
          isAdmin: staffRole === 'Admin',
          redirectTo: '/admin',
          user: safeStaff,
          ...(isMobileClient ? { token, expiresAt } : {}),
        },
        { status: 200, headers: { 'Cache-Control': 'no-store' } }
      );

      return isMobileClient ? response : setSessionCookie(response, token, req, ttlSeconds);
    }

    // === 2. Student Login Check (MongoDB) ===
    const userLimitKey = `student-login:${ip}:${lowerIdentifier}`;
    const ipLimitKey = `student-login-ip:${ip}`;

    const userLimit = checkRateLimit(userLimitKey, MAX_USER_FAILS, WINDOW_MS);
    const ipLimit = checkRateLimit(ipLimitKey, MAX_IP_FAILS, WINDOW_MS);
    if (userLimit.blocked || ipLimit.blocked) {
      const retryAfter = Math.max(userLimit.retryAfterSeconds, ipLimit.retryAfterSeconds);
      return NextResponse.json(
        { message: 'උත්සාහ කිරීම් වැඩි වී ඇත. කරුණාකර මිනිත්තු කිහිපයකින් නැවත උත්සාහ කරන්න.' },
        { status: 429, headers: { 'Retry-After': String(retryAfter) } }
      );
    }

    await connectToDatabase();

    const user = await User.findOne({
      $or: [{ username: cleanUsername }, { email: cleanUsername }],
    }).lean();

    if (!user || !user.password) {
      await bcrypt.compare(rawPassword, DUMMY_HASH);
      recordFailedAttempt(userLimitKey, WINDOW_MS);
      recordFailedAttempt(ipLimitKey, WINDOW_MS);
      return NextResponse.json({ message: 'WhatsApp අංකය හෝ මුරපදය වැරදියි.' }, { status: 401 });
    }

    const isHashed = user.password.startsWith('$2a$') || user.password.startsWith('$2b$');
    const isPasswordMatch = isHashed
      ? await bcrypt.compare(rawPassword, user.password)
      : safeStringEqual(user.password, rawPassword);

    if (!isPasswordMatch) {
      recordFailedAttempt(userLimitKey, WINDOW_MS);
      recordFailedAttempt(ipLimitKey, WINDOW_MS);
      return NextResponse.json({ message: 'WhatsApp අංකය හෝ මුරපදය වැරදියි.' }, { status: 401 });
    }

    if (user.status === 'Inactive') {
      return NextResponse.json(
        { message: 'ඔබගේ ගිණුම තාවකාලිකව අත්හිටුවා ඇත. කරුණාකර පන්ති භාරව කටයුතු කරන්නා අමතන්න.' },
        { status: 403 }
      );
    }

    // Single-Device Session ID + පරණ plain-text password එකක් නම් එකම query එකෙන් update කිරීම
    const sessionId = crypto.randomUUID();
    const updateFields = { activeSessionId: sessionId };

    if (!isHashed) {
      try {
        updateFields.password = await bcrypt.hash(rawPassword, 10);
      } catch (upgradeErr) {
        console.error('Password hash upgrade warning:', upgradeErr);
      }
    }

   await User.collection.updateOne({ _id: user._id }, { $set: updateFields });

    clearRateLimit(userLimitKey);

    const actualClasses =
      Array.isArray(user.classTypes) && user.classTypes.length > 0
        ? user.classTypes
        : ['Theory'];

    const safeUser = {
      name: user.name || '',
      username: user.email || user.username || cleanUsername,
      email: user.email || user.username || cleanUsername,
      alYear: user.alYear || '',
      center: user.center || 'Online',
      studentId: user.studentId || '',
      classTypes: actualClasses,
      role: 'Student',
    };

    const ttlSeconds = isMobileClient ? 60 * 60 * 24 * 30 : 60 * 60 * 24 * 7;
    const expiresAt = Math.floor(Date.now() / 1000) + ttlSeconds;

    const token = await createSessionToken(
      { sub: String(user._id), sid: sessionId, ...safeUser },
      ttlSeconds
    );

    const response = NextResponse.json(
      {
        message: 'සාර්ථකයි',
        role: 'Student',
        redirectTo: '/dashboard',
        user: safeUser,
        ...(isMobileClient ? { token, expiresAt } : {}),
      },
      { status: 200, headers: { 'Cache-Control': 'no-store' } }
    );

    return isMobileClient ? response : setSessionCookie(response, token, req, ttlSeconds);
  } catch (error) {
    console.error('Login Error:', error);
    return NextResponse.json(
      { message: 'සේවාදායකයේ දෝෂයක් මතු විය. නැවත උත්සාහ කරන්න.' },
      { status: 500 }
    );
  }
}