import { NextResponse } from 'next/server';
import connectToDatabase from '@/lib/mongodb';
import mongoose from 'mongoose';
import { requireRole } from '@/lib/auth';

export const dynamic = 'force-dynamic';

const TuteSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  pdfUrl: { type: String, required: true, trim: true },
  category: { type: String, required: true, trim: true },
  classTypes: { type: [String], default: [] },
  alYears: { type: [String], default: [] },
  isPrivate: { type: Boolean, default: false },
  allowedStudents: { type: [String], default: [] },
  isVisible: { type: Boolean, default: true },
  date: { type: Date, default: Date.now },
}, { strict: false });

TuteSchema.index({ isVisible: 1, alYears: 1, date: -1 });
TuteSchema.index({ category: 1, isVisible: 1, date: -1 });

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

const Tute = mongoose.models.Tute || mongoose.model('Tute', TuteSchema);
const User = mongoose.models.User || mongoose.model('User', UserSchema);

const NO_STORE_HEADERS = { 'Cache-Control': 'private, no-store' };

function sanitizeHttpUrl(rawUrl) {
  if (typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

function cleanStringArray(value) {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.map((item) => String(item || '').trim()).filter(Boolean))];
}

export async function POST(req) {
  try {
    const { errorResponse } = await requireRole(req, ['Admin']);
    if (errorResponse) return errorResponse;

    const body = await req.json().catch(() => null);
    if (!body) {
      return NextResponse.json({ message: 'වලංගු දත්ත ලබා දෙන්න.' }, { status: 400 });
    }

    const title = String(body.title || '').trim();
    const pdfUrl = sanitizeHttpUrl(body.pdfUrl);
    const category = String(body.category || 'Theory').trim().slice(0, 40) || 'Theory';
    const classTypes = cleanStringArray(body.classTypes);
    const alYears = cleanStringArray(body.alYears);
    const isPrivate = Boolean(body.isPrivate);
    const allowedStudents = isPrivate ? cleanStringArray(body.allowedStudents) : [];

    if (!title || !pdfUrl) {
      return NextResponse.json({ message: 'මාතෘකාව සහ වලංගු PDF ලින්ක් එකක් (https://) අනිවාර්ය වේ.' }, { status: 400 });
    }
    if (classTypes.length === 0 || alYears.length === 0) {
      return NextResponse.json({ message: 'අවම වශයෙන් එක් පන්ති වර්ගයක් සහ වර්ෂයක්/ශ්‍රේණියක් තෝරන්න.' }, { status: 400 });
    }

    await connectToDatabase();

    const newTute = new Tute({
      title,
      pdfUrl,
      category,
      classTypes,
      alYears,
      isPrivate,
      allowedStudents,
      isVisible: true,
    });

    await newTute.save();
    return NextResponse.json(
      { message: 'නිබන්ධනය සාර්ථකව එක් කළා!' },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  } catch (error) {
    console.error('Tute POST Error:', error);
    return NextResponse.json({ message: 'දෝෂයකි.' }, { status: 500 });
  }
}

export async function GET(req) {
  try {
    const { session, errorResponse } = await requireRole(req, ['Admin', 'Editor', 'Student']);
    if (errorResponse) return errorResponse;

    const { searchParams } = new URL(req.url);
    const year = String(searchParams.get('year') || 'All').trim();
    const category = String(searchParams.get('category') || '').trim();
    const wantsAdminView = searchParams.get('admin') === 'true';

    await connectToDatabase();

    // Admin management view (Admin role එකට පමණයි)
    if (wantsAdminView) {
      if (session.role !== 'Admin') {
        return NextResponse.json({ message: 'අවසර නොමැත.' }, { status: 403 });
      }
      const adminQuery = {};
      if (year && year !== 'All') {
        adminQuery.$or = [
          { alYears: year },
          { alYears: 'All' },
          { alYears: { $exists: false } },
          { alYears: { $size: 0 } },
        ];
      }
      if (category && category !== 'All') adminQuery.category = category;

      const tutes = await Tute.find(adminQuery).sort({ date: -1 }).lean();
      return NextResponse.json({ tutes }, { status: 200, headers: NO_STORE_HEADERS });
    }

    // Admin / Editor preview
    if (session.role === 'Admin' || session.role === 'Editor') {
      const staffQuery = { isVisible: { $ne: false } };
      if (year && year !== 'All') {
        staffQuery.$or = [
          { alYears: year },
          { alYears: 'All' },
          { alYears: { $exists: false } },
          { alYears: { $size: 0 } },
        ];
      }
      if (category && category !== 'All') staffQuery.category = category;

      const projection = session.role === 'Admin' ? {} : { allowedStudents: 0 };
      const tutes = await Tute.find(staffQuery, projection).sort({ date: -1 }).lean();
      return NextResponse.json({ tutes }, { status: 200, headers: NO_STORE_HEADERS });
    }

    // Student View: live user record මත server-side strict filtering
    if (!mongoose.Types.ObjectId.isValid(session.sub)) {
      return NextResponse.json({ message: 'වලංගු නොවන සැසියකි.' }, { status: 401 });
    }

    const liveUser = await User.findById(session.sub, {
      status: 1,
      alYear: 1,
      classTypes: 1,
      email: 1,
      username: 1,
    }).lean();

    if (!liveUser || liveUser.status === 'Inactive') {
      return NextResponse.json(
        { message: 'ඔබගේ ගිණුම අක්‍රිය කර ඇත. කරුණාකර පන්ති භාරව කටයුතු කරන්නා අමතන්න.' },
        { status: 403 }
      );
    }

    const studentYear = String(liveUser.alYear || '').trim();
    const studentClasses = Array.isArray(liveUser.classTypes) && liveUser.classTypes.length > 0
      ? liveUser.classTypes.map((c) => String(c).trim()).filter(Boolean)
      : ['Theory'];
    const studentIdentifiers = [...new Set(
      [liveUser.email, liveUser.username, session.email]
        .map((v) => String(v || '').trim())
        .filter(Boolean)
    )];

    const andConditions = [
      { isVisible: { $ne: false } },
      studentYear
        ? {
            $or: [
              { alYears: studentYear },
              { alYears: 'All' },
              { alYears: { $exists: false } },
              { alYears: { $size: 0 } },
            ],
          }
        : {
            $or: [
              { alYears: 'All' },
              { alYears: { $exists: false } },
              { alYears: { $size: 0 } },
            ],
          },
      {
        $or: [
          { classTypes: { $in: studentClasses } },
          { classTypes: { $exists: false } },
          { classTypes: { $size: 0 } },
        ],
      },
      {
        $or: [
          { isPrivate: { $ne: true } },
          { allowedStudents: { $in: studentIdentifiers } },
        ],
      },
    ];

    if (category && category !== 'All') {
      andConditions.push({ category });
    }

    // allowedStudents කිසිවිටෙක Student browser/app එකට යවන්නේ නැත
    const tutes = await Tute.find({ $and: andConditions }, { allowedStudents: 0 })
      .sort({ date: -1 })
      .lean();

    return NextResponse.json({ tutes }, { status: 200, headers: NO_STORE_HEADERS });
  } catch (error) {
    console.error('Tute GET Error:', error);
    return NextResponse.json({ message: 'දෝෂයකි.' }, { status: 500 });
  }
}

export async function PATCH(req) {
  try {
    const { errorResponse } = await requireRole(req, ['Admin']);
    if (errorResponse) return errorResponse;

    const body = await req.json().catch(() => null);
    const id = String(body?.id || '').trim();
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ message: 'වැරදි Tute ID එකකි.' }, { status: 400 });
    }

    await connectToDatabase();
    const updated = await Tute.findByIdAndUpdate(
      id,
      { $set: { isVisible: Boolean(body.isVisible) } },
      { new: true }
    );
    if (!updated) {
      return NextResponse.json({ message: 'නිබන්ධනය සොයාගැනීමට නොහැක.' }, { status: 404 });
    }

    return NextResponse.json(
      { message: 'යාවත්කාලීන විය.' },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  } catch (error) {
    console.error('Tute PATCH Error:', error);
    return NextResponse.json({ message: 'දෝෂයකි.' }, { status: 500 });
  }
}

export async function DELETE(req) {
  try {
    const { errorResponse } = await requireRole(req, ['Admin']);
    if (errorResponse) return errorResponse;

    const body = await req.json().catch(() => null);
    let id = String(body?.id || '').trim();
    if (!id) {
      const { searchParams } = new URL(req.url);
      id = String(searchParams.get('id') || '').trim();
    }

    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ message: 'වැරදි Tute ID එකකි.' }, { status: 400 });
    }

    await connectToDatabase();
    const deleted = await Tute.findByIdAndDelete(id);
    if (!deleted) {
      return NextResponse.json({ message: 'නිබන්ධනය සොයාගැනීමට නොහැක.' }, { status: 404 });
    }

    return NextResponse.json(
      { message: 'සාර්ථකව මකා දැමුවා.' },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  } catch (error) {
    console.error('Tute DELETE Error:', error);
    return NextResponse.json({ message: 'දෝෂයකි.' }, { status: 500 });
  }
}

export async function PUT(request) {
  try {
    const { errorResponse } = await requireRole(request, ['Admin']);
    if (errorResponse) return errorResponse;

    const body = await request.json().catch(() => null);
    const id = String(body?.id || '').trim();
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ message: 'වැරදි Tute ID එකකි.' }, { status: 400 });
    }

    const title = String(body.title || '').trim();
    const pdfUrl = sanitizeHttpUrl(body.pdfUrl);
    const category = String(body.category || 'Theory').trim().slice(0, 40) || 'Theory';
    const classTypes = cleanStringArray(body.classTypes);
    const alYears = cleanStringArray(body.alYears);
    const isPrivate = Boolean(body.isPrivate);
    const allowedStudents = isPrivate ? cleanStringArray(body.allowedStudents) : [];

    if (!title || !pdfUrl) {
      return NextResponse.json({ message: 'මාතෘකාව සහ වලංගු PDF ලින්ක් එකක් (https://) අනිවාර්ය වේ.' }, { status: 400 });
    }
    if (classTypes.length === 0 || alYears.length === 0) {
      return NextResponse.json({ message: 'අවම වශයෙන් එක් පන්ති වර්ගයක් සහ වර්ෂයක්/ශ්‍රේණියක් තෝරන්න.' }, { status: 400 });
    }

    await connectToDatabase();

    const updatedTute = await Tute.findByIdAndUpdate(
      id,
      {
        $set: {
          title,
          pdfUrl,
          category,
          classTypes,
          alYears,
          isPrivate,
          allowedStudents,
        },
      },
      { new: true, strict: false }
    );

    if (!updatedTute) {
      return NextResponse.json({ message: 'නිබන්ධනය සොයාගැනීමට නොහැක.' }, { status: 404 });
    }

    return NextResponse.json(
      { message: 'සාර්ථකව යාවත්කාලීන විය.' },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  } catch (error) {
    console.error('Tute PUT Error:', error);
    return NextResponse.json({ message: 'දෝෂයකි.' }, { status: 500 });
  }
}