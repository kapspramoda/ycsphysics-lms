import { NextResponse } from 'next/server';
import connectToDatabase from '@/lib/mongodb';
import mongoose from 'mongoose';
import { requireRole } from '@/lib/auth';

export const dynamic = 'force-dynamic';

const AttendanceSchema = new mongoose.Schema({
  date: { type: String, required: true, trim: true },
  alYear: { type: String, required: true, trim: true },
  email: { type: String, required: true, trim: true },
  status: { type: String, required: true, trim: true },
  note: { type: String, default: '', trim: true },
  timestamp: { type: Date, default: Date.now },
}, { strict: false });

AttendanceSchema.index({ date: 1, email: 1 });
AttendanceSchema.index({ alYear: 1, date: -1 });

const UserSchema = new mongoose.Schema({
  email: { type: String },
  username: { type: String },
  status: { type: String, default: 'Active' },
}, { strict: false });

const Attendance = mongoose.models.Attendance || mongoose.model('Attendance', AttendanceSchema);
const User = mongoose.models.User || mongoose.model('User', UserSchema);

const NO_STORE_HEADERS = { 'Cache-Control': 'private, no-store' };

const escapeRegex = (str) => String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export async function POST(req) {
  try {
    const { errorResponse } = await requireRole(req, ['Admin', 'Editor']);
    if (errorResponse) return errorResponse;

    const body = await req.json().catch(() => null);
    if (!body) {
      return NextResponse.json({ message: 'වලංගු දත්ත ලබා දෙන්න.' }, { status: 400 });
    }

    const date = String(body.date || '').trim().slice(0, 30);
    const alYear = String(body.alYear || '').trim().slice(0, 30);
    const email = String(body.email || '').trim().slice(0, 120);
    const status = String(body.status || '').trim().slice(0, 40);
    const note = typeof body.note === 'string' ? body.note.trim().slice(0, 300) : '';

    if (!date || !alYear || !email || !status) {
      return NextResponse.json(
        { message: 'දිනය, කණ්ඩායම, සිසුවාගේ අංකය සහ පැමිණීමේ තත්ත්වය අනිවාර්ය වේ.' },
        { status: 400 }
      );
    }

    await connectToDatabase();

    const existing = await Attendance.findOne({ date, email });
    if (existing) {
      existing.status = status;
      existing.alYear = alYear;
      if (note) existing.note = note;
      await existing.save();
    } else {
      await new Attendance({ date, alYear, email, status, note }).save();
    }

    return NextResponse.json(
      { message: 'පැමිණීම සටහන් කළා! ✅' },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  } catch (error) {
    console.error('Attendance POST Error:', error);
    return NextResponse.json({ message: 'දෝෂයක් මතු විය.' }, { status: 500 });
  }
}

export async function GET(req) {
  try {
    const { session, errorResponse } = await requireRole(req, ['Admin', 'Editor', 'Student']);
    if (errorResponse) return errorResponse;

    const { searchParams } = new URL(req.url);
    const date = String(searchParams.get('date') || '').trim();
    const month = String(searchParams.get('month') || '').trim();
    const year = String(searchParams.get('year') || '').trim();
    const requestedEmail = String(searchParams.get('email') || '').trim();

    await connectToDatabase();

    const query = {};

    if (session.role === 'Student') {
      if (!mongoose.Types.ObjectId.isValid(session.sub)) {
        return NextResponse.json({ message: 'වලංගු නොවන සැසියකි.' }, { status: 401 });
      }
      const liveUser = await User.findById(session.sub, { status: 1, email: 1, username: 1 }).lean();
      if (!liveUser || liveUser.status === 'Inactive') {
        return NextResponse.json(
          { message: 'ඔබගේ ගිණුම අක්‍රිය කර ඇත. කරුණාකර පන්ති භාරව කටයුතු කරන්නා අමතන්න.' },
          { status: 403 }
        );
      }
      // Student ට තමන්ගේම attendance පමණක් ලැබේ
      query.email = String(liveUser.email || liveUser.username || session.email || '').trim();
    } else {
      if (requestedEmail) query.email = requestedEmail;
      if (year && year !== 'All') query.alYear = year;
    }

    if (date) {
      query.date = date;
    } else if (month) {
      if (!/^\d{4}-(0?[1-9]|1[0-2])$/.test(month)) {
        return NextResponse.json({ message: 'වැරදි මාස ආකෘතියකි (YYYY-MM).' }, { status: 400 });
      }
      query.date = { $regex: new RegExp(`^${escapeRegex(month)}(?:-|$)`) };
    }

    const records = await Attendance.find(query).sort({ timestamp: -1 }).lean();
    return NextResponse.json({ records }, { status: 200, headers: NO_STORE_HEADERS });
  } catch (error) {
    console.error('Attendance GET Error:', error);
    return NextResponse.json({ message: 'දෝෂයක් මතු විය.' }, { status: 500 });
  }
}

export async function DELETE(req) {
  try {
    const { errorResponse } = await requireRole(req, ['Admin', 'Editor']);
    if (errorResponse) return errorResponse;

    const body = await req.json().catch(() => null);
    const id = String(body?.id || '').trim();
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ message: 'වැරදි Attendance ID එකකි.' }, { status: 400 });
    }

    await connectToDatabase();
    const deleted = await Attendance.findByIdAndDelete(id);
    if (!deleted) {
      return NextResponse.json({ message: 'වාර්තාව සොයාගැනීමට නොහැක.' }, { status: 404 });
    }

    return NextResponse.json(
      { message: 'මකා දැමුවා.' },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  } catch (error) {
    console.error('Attendance DELETE Error:', error);
    return NextResponse.json({ message: 'දෝෂයක් මතු විය.' }, { status: 500 });
  }
}