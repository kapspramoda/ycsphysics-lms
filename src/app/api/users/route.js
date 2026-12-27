import bcrypt from 'bcryptjs';
import { NextResponse } from 'next/server';
import connectToDatabase from '@/lib/mongodb';
import mongoose from 'mongoose';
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

UserSchema.index({ alYear: 1, createdAt: -1 });
UserSchema.index({ email: 1 });
UserSchema.index({ username: 1 });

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

    if (!cleanName || !cleanEmail || !rawPassword) {
      return NextResponse.json({ message: 'නම, WhatsApp අංකය සහ මුරපදය අනිවාර්ය වේ.' }, { status: 400 });
    }
    if (rawPassword.length > 200) {
      return NextResponse.json({ message: 'මුරපදය ඉතා දිග වැඩිය.' }, { status: 400 });
    }

    await connectToDatabase();

    const existingUser = await User.findOne(
      { $or: [{ email: cleanEmail }, { username: cleanEmail }] },
      { _id: 1 }
    ).lean();

    if (existingUser) {
      return NextResponse.json({ message: 'මෙම අංකයෙන් ගිණුමක් දැනටමත් පවතී!' }, { status: 400 });
    }

    const finalClasses = Array.isArray(body.classTypes) && body.classTypes.length > 0
      ? [...new Set(body.classTypes.map((c) => String(c).trim()).filter(Boolean))]
      : ['Theory'];

    const defaultCohort = siteConfig.defaultCohorts?.[0] || '2027';
    const hashedPassword = await bcrypt.hash(rawPassword, 10);

    const newUser = new User({
      name: cleanName,
      nic: String(body.nic || '').trim(),
      studentId: String(body.studentId || '').trim(),
      email: cleanEmail,
      username: cleanEmail,
      password: hashedPassword,
      alYear: String(body.alYear || defaultCohort).trim(),
      center: String(body.center || 'Online').trim(),
      classTypes: finalClasses,
      status: 'Active',
      role: 'Student',
      mustChangePassword: false,
    });

    await newUser.save();
    return NextResponse.json(
      { message: 'සාර්ථකයි!' },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  } catch (error) {
    console.error('User POST Error:', error);
    return NextResponse.json({ message: 'දෝෂයක් මතු විය.' }, { status: 500 });
  }
}

export async function GET(req) {
  try {
    const { errorResponse } = await requireRole(req, ['Admin', 'Editor']);
    if (errorResponse) return errorResponse;

    const { searchParams } = new URL(req.url);
    const year = String(searchParams.get('year') || 'All').trim();
    await connectToDatabase();

    const query = {
      username: { $nin: ['admin', 'editor', 'chemadmin', 'chemeditor'] },
      role: { $nin: ['Admin', 'Editor'] },
    };
    if (year && year !== 'All') query.alYear = year;

    const defaultCohort = siteConfig.defaultCohorts?.[0] || '';
    const users = await User.find(query, { password: 0 }).sort({ createdAt: -1 }).lean();

    const formattedUsers = users.map((u) => ({
      _id: u._id,
      name: u.name || 'Unknown',
      nic: u.nic || '',
      studentId: u.studentId || '',
      email: u.email || u.username || 'No Number',
      alYear: u.alYear || defaultCohort,
      center: u.center || 'Online',
      classTypes: Array.isArray(u.classTypes) && u.classTypes.length > 0 ? u.classTypes : ['Theory'],
      status: u.status || 'Active',
    }));

    return NextResponse.json(
      { users: formattedUsers },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  } catch (error) {
    console.error('User GET Error:', error);
    return NextResponse.json({ message: 'දෝෂයක් මතු විය.' }, { status: 500 });
  }
}

export async function PATCH(req) {
  try {
    const { errorResponse } = await requireRole(req, ['Admin']);
    if (errorResponse) return errorResponse;

    const body = await req.json().catch(() => null);
    const id = String(body?.id || '').trim();
    const status = body?.status;

    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ message: 'වැරදි User ID එකකි.' }, { status: 400 });
    }
    if (status !== 'Active' && status !== 'Inactive') {
      return NextResponse.json({ message: 'වැරදි status අගයකි.' }, { status: 400 });
    }

    await connectToDatabase();
    const updated = await User.findByIdAndUpdate(id, { $set: { status } }, { new: true });
    if (!updated) {
      return NextResponse.json({ message: 'සිසුවා සොයාගැනීමට නොහැක.' }, { status: 404 });
    }

    return NextResponse.json(
      { message: 'Status updated' },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  } catch (error) {
    console.error('User PATCH Error:', error);
    return NextResponse.json({ message: 'Error updating' }, { status: 500 });
  }
}

export async function DELETE(req) {
  try {
    const { errorResponse } = await requireRole(req, ['Admin']);
    if (errorResponse) return errorResponse;

    const body = await req.json().catch(() => null);
    const id = String(body?.id || '').trim();
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ message: 'වැරදි User ID එකකි.' }, { status: 400 });
    }

    await connectToDatabase();
    const deleted = await User.findByIdAndDelete(id);
    if (!deleted) {
      return NextResponse.json({ message: 'සිසුවා සොයාගැනීමට නොහැක.' }, { status: 404 });
    }

    return NextResponse.json(
      { message: 'User deleted' },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  } catch (error) {
    console.error('User DELETE Error:', error);
    return NextResponse.json({ message: 'Error deleting' }, { status: 500 });
  }
}

export async function PUT(request) {
  try {
    const { errorResponse } = await requireRole(request, ['Admin']);
    if (errorResponse) return errorResponse;

    const body = await request.json().catch(() => null);
    const id = String(body?.id || '').trim();

    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ message: 'වැරදි User ID එකකි.' }, { status: 400 });
    }

    const cleanName = String(body.name || '').trim();
    const cleanEmail = String(body.email || '').trim();
    if (!cleanName || !cleanEmail) {
      return NextResponse.json({ message: 'නම සහ WhatsApp අංකය අනිවාර්ය වේ.' }, { status: 400 });
    }

    await connectToDatabase();

    const duplicate = await User.findOne(
      {
        _id: { $ne: id },
        $or: [{ email: cleanEmail }, { username: cleanEmail }],
      },
      { _id: 1 }
    ).lean();

    if (duplicate) {
      return NextResponse.json({ message: 'මෙම WhatsApp අංකයෙන් වෙනත් ගිණුමක් දැනටමත් පවතී!' }, { status: 400 });
    }

    const finalClasses = Array.isArray(body.classTypes) && body.classTypes.length > 0
      ? [...new Set(body.classTypes.map((c) => String(c).trim()).filter(Boolean))]
      : ['Theory'];

    const defaultCohort = siteConfig.defaultCohorts?.[0] || '2027';

    const updateData = {
      name: cleanName,
      nic: String(body.nic || '').trim(),
      studentId: String(body.studentId || '').trim(),
      email: cleanEmail,
      username: cleanEmail,
      alYear: String(body.alYear || defaultCohort).trim(),
      center: String(body.center || 'Online').trim(),
      classTypes: finalClasses,
    };

    if (typeof body.password === 'string' && body.password.length > 0) {
      if (body.password.length > 200) {
        return NextResponse.json({ message: 'මුරපදය ඉතා දිග වැඩිය.' }, { status: 400 });
      }
      updateData.password = await bcrypt.hash(body.password, 10);
      updateData.mustChangePassword = false;
    }

    const updatedUser = await User.findByIdAndUpdate(id, { $set: updateData }, { new: true, strict: false });
    if (!updatedUser) {
      return NextResponse.json({ message: 'සිසුවා සොයාගැනීමට නොහැක.' }, { status: 404 });
    }

    return NextResponse.json(
      { message: 'සිසුවා සාර්ථකව යාවත්කාලීන විය.' },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  } catch (error) {
    console.error('Update Error:', error);
    return NextResponse.json({ message: 'දත්ත යාවත්කාලීන කිරීමේදී දෝෂයක් මතු විය.' }, { status: 500 });
  }
}