import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { NextResponse } from 'next/server';
import connectToDatabase from '@/lib/mongodb';
import mongoose from 'mongoose';
import { requireRole } from '@/lib/auth';
import { checkRateLimit, getClientIp, recordFailedAttempt } from '@/lib/rateLimit';

export const dynamic = 'force-dynamic';

const PwRequestSchema = new mongoose.Schema({
  phone: { type: String, required: true, trim: true },
  studentName: { type: String, default: '', trim: true },
  status: { type: String, enum: ['Pending', 'Approved', 'Rejected'], default: 'Pending' },
  date: { type: Date, default: Date.now },
  reviewedAt: { type: Date, default: null },
  reviewedBy: { type: String, default: '' },
}, { strict: false });

PwRequestSchema.index({ status: 1, date: -1 });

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
  mustChangePassword: { type: Boolean, default: false },
}, { strict: false });

const PwRequest = mongoose.models.PwRequest || mongoose.model('PwRequest', PwRequestSchema);
const User = mongoose.models.User || mongoose.model('User', UserSchema);

const NO_STORE_HEADERS = { 'Cache-Control': 'private, no-store' };
const WINDOW_MS = 15 * 60 * 1000;
const MAX_IP_REQUESTS = 10;
const MAX_PHONE_REQUESTS = 3;

const GENERIC_SUBMIT_MESSAGE =
  'ඔබගේ ඉල්ලීම ලැබී ඇත. ගිණුමක් පවතී නම් පරිපාලක (Admin) විසින් පරීක්ෂා කර WhatsApp හරහා තාවකාලික මුරපදයක් ලබා දෙනු ඇත.';

function generateTempPassword(length = 10) {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += alphabet[crypto.randomInt(0, alphabet.length)];
  }
  return result;
}

export async function POST(req) {
  try {
    const body = await req.json().catch(() => null);
    const rawPhone = typeof body?.phone === 'string' ? body.phone.trim() : '';
    const normalizedPhone = rawPhone.replace(/[\s-]/g, '');

    if (!normalizedPhone || !/^[0-9+]{7,15}$/.test(normalizedPhone)) {
      return NextResponse.json(
        { message: 'කරුණාකර වලංගු WhatsApp අංකයක් ඇතුළත් කරන්න.' },
        { status: 400 }
      );
    }

    const ip = getClientIp(req);
    const ipKey = `pw-reset-ip:${ip}`;
    const phoneKey = `pw-reset-phone:${ip}:${normalizedPhone}`;

    const ipCheck = checkRateLimit(ipKey, MAX_IP_REQUESTS, WINDOW_MS);
    const phoneCheck = checkRateLimit(phoneKey, MAX_PHONE_REQUESTS, WINDOW_MS);
    if (ipCheck.blocked || phoneCheck.blocked) {
      const retryAfter = Math.max(ipCheck.retryAfterSeconds, phoneCheck.retryAfterSeconds);
      return NextResponse.json(
        { message: 'ඉල්ලීම් ගණන වැඩි වී ඇත. කරුණාකර මිනිත්තු කිහිපයකින් නැවත උත්සාහ කරන්න.' },
        { status: 429, headers: { 'Retry-After': String(retryAfter) } }
      );
    }

    recordFailedAttempt(ipKey, WINDOW_MS);
    recordFailedAttempt(phoneKey, WINDOW_MS);

    await connectToDatabase();

    const user = await User.findOne(
      {
        $or: [
          { username: rawPhone },
          { email: rawPhone },
          { username: normalizedPhone },
          { email: normalizedPhone },
        ],
      },
      { name: 1, email: 1, username: 1, status: 1 }
    ).lean();

    // ගිණුමක් නැති වුණත් generic 200 return කරයි (Phone Enumeration වැළැක්වීමට)
    if (!user || user.status === 'Inactive') {
      return NextResponse.json(
        { message: GENERIC_SUBMIT_MESSAGE },
        { status: 200, headers: NO_STORE_HEADERS }
      );
    }

    const canonicalPhone = String(user.email || user.username || normalizedPhone).trim();

    // දැනටමත් Pending ඉල්ලීමක් තියේ නම් duplicate එකක් නොසාදයි
    const existingPending = await PwRequest.findOne({
      phone: canonicalPhone,
      status: 'Pending',
    }).lean();

    if (!existingPending) {
      // Plain-text newPassword කිසිවිටෙක MongoDB එකේ සේව් නොකරයි
      await new PwRequest({
        phone: canonicalPhone,
        studentName: String(user.name || '').trim(),
        status: 'Pending',
      }).save();
    }

    return NextResponse.json(
      { message: GENERIC_SUBMIT_MESSAGE },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  } catch (error) {
    console.error('Forgot Password POST Error:', error);
    return NextResponse.json({ message: 'දෝෂයක් මතු විය.' }, { status: 500 });
  }
}

export async function GET(req) {
  try {
    const { errorResponse } = await requireRole(req, ['Admin']);
    if (errorResponse) return errorResponse;

    await connectToDatabase();
    // පරණ docs වල newPassword තිබුණත් projection එකෙන් එය ඉවත් කරයි
    const requests = await PwRequest.find(
      { status: 'Pending' },
      { phone: 1, studentName: 1, status: 1, date: 1 }
    ).sort({ date: -1 }).lean();

    return NextResponse.json({ requests }, { status: 200, headers: NO_STORE_HEADERS });
  } catch (error) {
    console.error('Forgot Password GET Error:', error);
    return NextResponse.json({ message: 'දෝෂයක් මතු විය.' }, { status: 500 });
  }
}

export async function PATCH(req) {
  try {
    const { session, errorResponse } = await requireRole(req, ['Admin']);
    if (errorResponse) return errorResponse;

    const body = await req.json().catch(() => null);
    const id = String(body?.id || '').trim();
    const action = body?.action;

    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ message: 'වැරදි Request ID එකකි.' }, { status: 400 });
    }
    if (action !== 'Approve' && action !== 'Reject') {
      return NextResponse.json({ message: 'වැරදි action එකකි.' }, { status: 400 });
    }

    await connectToDatabase();

    const pwReq = await PwRequest.findById(id);
    if (!pwReq) {
      return NextResponse.json({ message: 'ඉල්ලීම සොයාගැනීමට නොහැක.' }, { status: 404 });
    }
    if (pwReq.status !== 'Pending') {
      return NextResponse.json({ message: 'මෙම ඉල්ලීම දැනටමත් සකස් කර ඇත.' }, { status: 409 });
    }

    if (action === 'Approve') {
      const tempPassword = generateTempPassword(10);
      const hashedPassword = await bcrypt.hash(tempPassword, 10);

      const updatedUser = await User.findOneAndUpdate(
        { $or: [{ username: pwReq.phone }, { email: pwReq.phone }] },
        { $set: { password: hashedPassword, mustChangePassword: true } },
        { new: true }
      );

      if (!updatedUser) {
        await PwRequest.updateOne(
          { _id: pwReq._id },
          {
            $set: { status: 'Rejected', reviewedAt: new Date(), reviewedBy: session.email },
            $unset: { newPassword: '' },
          }
        );
        return NextResponse.json({ message: 'අදාළ සිසුවාගේ ගිණුම සොයාගත නොහැක.' }, { status: 404 });
      }

      await PwRequest.updateOne(
        { _id: pwReq._id },
        {
          $set: { status: 'Approved', reviewedAt: new Date(), reviewedBy: session.email },
          $unset: { newPassword: '' },
        }
      );

      // තාවකාලික මුරපදය WhatsApp යැවීමට එක් වරක් පමණක් Admin වෙත යවයි (DB එකේ plain text නැත)
      return NextResponse.json(
        {
          message: 'තාවකාලික මුරපදය සකස් කරන ලදී.',
          phone: pwReq.phone,
          password: tempPassword,
          tempPassword,
        },
        { status: 200, headers: NO_STORE_HEADERS }
      );
    }

    await PwRequest.updateOne(
      { _id: pwReq._id },
      {
        $set: { status: 'Rejected', reviewedAt: new Date(), reviewedBy: session.email },
        $unset: { newPassword: '' },
      }
    );

    return NextResponse.json(
      { message: 'ඉල්ලීම ප්‍රතික්ෂේප කරන ලදී.', phone: pwReq.phone },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  } catch (error) {
    console.error('Forgot Password PATCH Error:', error);
    return NextResponse.json({ message: 'දෝෂයක් මතු විය.' }, { status: 500 });
  }
}