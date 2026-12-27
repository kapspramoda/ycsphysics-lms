import { NextResponse } from 'next/server';
import connectToDatabase from '@/lib/mongodb';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { requireRole } from '@/lib/auth';
import { siteConfig } from '@/config/siteConfig';

export const dynamic = 'force-dynamic';

const UserSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  nic: { type: String, default: '', trim: true },
  studentId: { type: String, default: '', trim: true },
  username: { type: String, trim: true },
  email: { type: String, trim: true },
  password: { type: String, required: true },
  alYear: { type: String, default: '', trim: true },
  center: { type: String, default: 'Online', trim: true },
  classTypes: { type: [String], default: ['Theory'] },
  status: { type: String, default: 'Active' },
  role: { type: String, default: 'Student' },
  mustChangePassword: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
}, { strict: false });

const User = mongoose.models.User || mongoose.model('User', UserSchema);

const NO_STORE_HEADERS = { 'Cache-Control': 'private, no-store' };

export async function POST(req) {
  try {
    const { errorResponse } = await requireRole(req, ['Admin']);
    if (errorResponse) return errorResponse;

    const body = await req.json().catch(() => null);
    if (!body) {
      return NextResponse.json({ message: 'වලංගු දත්ත ලබා දෙන්න.' }, { status: 400 });
    }

    const cleanName = String(body.name || '').trim();
    const cleanEmail = String(body.email || '').trim();
    const rawPassword = typeof body.password === 'string' ? body.password : '';
    const defaultCohort = siteConfig.defaultCohorts?.[0] || '2027';
    const alYear = String(body.alYear || defaultCohort).trim();
    const center = String(body.center || 'Online').trim();
    const classTypes = Array.isArray(body.classTypes) && body.classTypes.length > 0
      ? [...new Set(body.classTypes.map((c) => String(c).trim()).filter(Boolean))]
      : ['Theory'];

    if (!cleanName || !cleanEmail || !rawPassword) {
      return NextResponse.json({ message: 'නම, දුරකථන අංකය/ඊමේල් සහ මුරපදය අනිවාර්ය වේ.' }, { status: 400 });
    }
    if (rawPassword.length < 6 || rawPassword.length > 200) {
      return NextResponse.json({ message: 'මුරපදය අකුරු 6ත් 200ත් අතර විය යුතුය.' }, { status: 400 });
    }

    await connectToDatabase();

    const existingUser = await User.findOne(
      { $or: [{ email: cleanEmail }, { username: cleanEmail }] },
      { _id: 1 }
    ).lean();

    if (existingUser) {
      return NextResponse.json({ message: 'මෙම ගිණුම දැනටමත් භාවිතයේ පවතී.' }, { status: 400 });
    }

    const hashedPassword = await bcrypt.hash(rawPassword, 10);

    await new User({
      name: cleanName,
      email: cleanEmail,
      username: cleanEmail,
      password: hashedPassword,
      alYear,
      center,
      classTypes,
      status: 'Active',
      role: 'Student',
      mustChangePassword: false,
    }).save();

    return NextResponse.json(
      { message: 'ලියාපදිංචිය සාර්ථකයි!' },
      { status: 201, headers: NO_STORE_HEADERS }
    );
  } catch (error) {
    console.error('Register Error:', error);
    return NextResponse.json({ message: 'සේවාදායකයේ දෝෂයක් මතු විය.' }, { status: 500 });
  }
}