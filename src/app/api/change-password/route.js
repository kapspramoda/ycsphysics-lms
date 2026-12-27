import { NextResponse } from 'next/server';
import connectToDatabase from '@/lib/mongodb';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { requireRole, safeStringEqual } from '@/lib/auth';
import { checkRateLimit, clearRateLimit, getClientIp, recordFailedAttempt } from '@/lib/rateLimit';

export const dynamic = 'force-dynamic';

const UserSchema = new mongoose.Schema({
  name: String,
  username: { type: String },
  email: { type: String },
  password: String,
  alYear: String,
  status: { type: String, default: 'Active' },
  mustChangePassword: { type: Boolean, default: false },
}, { strict: false });

const User = mongoose.models.User || mongoose.model('User', UserSchema);

const NO_STORE_HEADERS = { 'Cache-Control': 'private, no-store' };
const WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILS = 8;

export async function POST(req) {
  try {
    const { session, errorResponse } = await requireRole(req, ['Student', 'Admin', 'Editor']);
    if (errorResponse) return errorResponse;

    if (session.role !== 'Student') {
      return NextResponse.json(
        { message: 'Admin/Editor මුරපද වෙනස් කිරීම server environment (.env.local) හරහා සිදු කළ යුතුය.' },
        { status: 403, headers: NO_STORE_HEADERS }
      );
    }

    if (!mongoose.Types.ObjectId.isValid(session.sub)) {
      return NextResponse.json({ message: 'වලංගු නොවන සැසියකි.' }, { status: 401 });
    }

    const body = await req.json().catch(() => null);
    const currentPassword = typeof body?.currentPassword === 'string' ? body.currentPassword : '';
    const newPassword = typeof body?.newPassword === 'string' ? body.newPassword : '';

    if (!currentPassword || !newPassword) {
      return NextResponse.json(
        { message: 'දැනට ඇති මුරපදය සහ නව මුරපදය ඇතුළත් කරන්න.' },
        { status: 400 }
      );
    }
    if (newPassword.length < 6 || newPassword.length > 200 || currentPassword.length > 200) {
      return NextResponse.json(
        { message: 'නව මුරපදය අවම අකුරු 6ත් 200ත් අතර විය යුතුය.' },
        { status: 400 }
      );
    }
    if (safeStringEqual(currentPassword, newPassword)) {
      return NextResponse.json(
        { message: 'නව මුරපදය දැනට ඇති මුරපදයට වඩා වෙනස් විය යුතුය.' },
        { status: 400 }
      );
    }

    const ip = getClientIp(req);
    const limitKey = `change-pw:${ip}:${session.sub}`;
    const limit = checkRateLimit(limitKey, MAX_FAILS, WINDOW_MS);
    if (limit.blocked) {
      return NextResponse.json(
        { message: 'වැරදි උත්සාහ කිරීම් වැඩි වී ඇත. කරුණාකර මිනිත්තු 15කින් නැවත උත්සාහ කරන්න.' },
        { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } }
      );
    }

    await connectToDatabase();

    const user = await User.findById(session.sub).lean();
    if (!user || !user.password) {
      return NextResponse.json({ message: 'ගිණුමක් සොයාගත නොහැක.' }, { status: 404 });
    }
    if (user.status === 'Inactive') {
      return NextResponse.json(
        { message: 'ඔබගේ ගිණුම තාවකාලිකව අත්හිටුවා ඇත.' },
        { status: 403 }
      );
    }

    const isHashed = user.password.startsWith('$2a$') || user.password.startsWith('$2b$');
    const isMatch = isHashed
      ? await bcrypt.compare(currentPassword, user.password)
      : safeStringEqual(user.password, currentPassword);

    if (!isMatch) {
      recordFailedAttempt(limitKey, WINDOW_MS);
      return NextResponse.json(
        { message: 'ඔබ ඇතුළත් කළ දැනට ඇති මුරපදය වැරදියි!' },
        { status: 400 }
      );
    }

    clearRateLimit(limitKey);

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await User.updateOne(
      { _id: user._id },
      {
        $set: {
          password: hashedPassword,
          mustChangePassword: false,
          passwordChangedAt: new Date(),
        },
      }
    );

    return NextResponse.json(
      { message: 'මුරපදය සාර්ථකව වෙනස් කරන ලදී!' },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  } catch (error) {
    console.error('Password Change Error:', error);
    return NextResponse.json({ message: 'සේවාදායකයේ දෝෂයක් මතු විය.' }, { status: 500 });
  }
}