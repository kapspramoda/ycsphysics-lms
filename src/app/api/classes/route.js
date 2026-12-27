import { NextResponse } from 'next/server';
import connectToDatabase from '@/lib/mongodb';
import mongoose from 'mongoose';
import { requireRole } from '@/lib/auth';

export const dynamic = 'force-dynamic';

const ClassSchema = new mongoose.Schema({
  alYear: { type: String, required: true, trim: true },
  classType: { type: String, required: true, trim: true },
  title: { type: String, required: true, trim: true },
  center: { type: String, required: true, trim: true },
  institute: { type: String, default: '', trim: true },
  day: { type: String, default: '', trim: true },
  time: { type: String, default: '', trim: true },
  note: { type: String, default: '', trim: true },
  isHot: { type: Boolean, default: false },
  showOnHome: { type: Boolean, default: true },
  isActive: { type: Boolean, default: true },
  createdAt: { type: Date, default: Date.now },
});

const ClassModel = mongoose.models.ClassModel || mongoose.model('ClassModel', ClassSchema);

const NO_STORE_HEADERS = { 'Cache-Control': 'no-store' };

// Public endpoint (Landing Page කාලසටහන login නොවී පෙන්වීමට)
export async function GET() {
  try {
    await connectToDatabase();
    const classes = await ClassModel.find({ isActive: true }, { __v: 0 })
      .sort({ alYear: -1, createdAt: -1 })
      .lean();
    return NextResponse.json({ classes }, { status: 200, headers: NO_STORE_HEADERS });
  } catch (error) {
    console.error('Classes GET Error:', error);
    return NextResponse.json({ message: 'දෝෂයක් මතු විය.' }, { status: 500 });
  }
}

export async function POST(req) {
  try {
    const { errorResponse } = await requireRole(req, ['Admin']);
    if (errorResponse) return errorResponse;

    const body = await req.json().catch(() => null);
    if (!body) {
      return NextResponse.json({ message: 'වලංගු දත්ත ලබා දෙන්න.' }, { status: 400 });
    }

    const alYear = String(body.alYear || '').trim();
    const classType = String(body.classType || 'Theory').trim();
    const center = String(body.center || '').trim();
    const title = String(body.title || '').trim() || `${alYear} ${classType.toUpperCase()}`;

    if (!alYear || !center) {
      return NextResponse.json({ message: 'වර්ෂය/ශ්‍රේණිය සහ මධ්‍යස්ථානය අනිවාර්ය වේ.' }, { status: 400 });
    }

    await connectToDatabase();
    const newClass = new ClassModel({
      alYear,
      classType,
      title,
      center,
      institute: String(body.institute || '').trim(),
      day: String(body.day || '').trim(),
      time: String(body.time || '').trim(),
      note: String(body.note || '').trim(),
      isHot: Boolean(body.isHot),
      showOnHome: typeof body.showOnHome === 'boolean' ? body.showOnHome : true,
      isActive: true,
    });
    await newClass.save();

    return NextResponse.json(
      { message: 'පන්තිය සාර්ථකව එක් කරන ලදී!', classData: newClass },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  } catch (error) {
    console.error('Classes POST Error:', error);
    return NextResponse.json({ message: 'දෝෂයක් මතු විය.' }, { status: 500 });
  }
}

export async function PUT(req) {
  try {
    const { errorResponse } = await requireRole(req, ['Admin']);
    if (errorResponse) return errorResponse;

    const body = await req.json().catch(() => null);
    const id = String(body?.id || '').trim();
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ message: 'වැරදි Class ID එකකි.' }, { status: 400 });
    }

    const alYear = String(body.alYear || '').trim();
    const classType = String(body.classType || 'Theory').trim();
    const center = String(body.center || '').trim();
    const title = String(body.title || '').trim() || `${alYear} ${classType.toUpperCase()}`;

    if (!alYear || !center) {
      return NextResponse.json({ message: 'වර්ෂය/ශ්‍රේණිය සහ මධ්‍යස්ථානය අනිවාර්ය වේ.' }, { status: 400 });
    }

    const updateFields = {
      alYear,
      classType,
      title,
      center,
      institute: String(body.institute || '').trim(),
      day: String(body.day || '').trim(),
      time: String(body.time || '').trim(),
      note: String(body.note || '').trim(),
      isHot: Boolean(body.isHot),
    };
    if (typeof body.showOnHome === 'boolean') {
      updateFields.showOnHome = body.showOnHome;
    }

    await connectToDatabase();
    const updated = await ClassModel.findByIdAndUpdate(id, { $set: updateFields }, { new: true });
    if (!updated) {
      return NextResponse.json({ message: 'පන්තිය සොයාගැනීමට නොහැක.' }, { status: 404 });
    }

    return NextResponse.json(
      { message: 'පන්තිය යාවත්කාලීන විය!' },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  } catch (error) {
    console.error('Classes PUT Error:', error);
    return NextResponse.json({ message: 'දෝෂයක් මතු විය.' }, { status: 500 });
  }
}

export async function DELETE(req) {
  try {
    const { errorResponse } = await requireRole(req, ['Admin']);
    if (errorResponse) return errorResponse;

    const body = await req.json().catch(() => null);
    const id = String(body?.id || '').trim();
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ message: 'වැරදි Class ID එකකි.' }, { status: 400 });
    }

    await connectToDatabase();
    const deleted = await ClassModel.findByIdAndDelete(id);
    if (!deleted) {
      return NextResponse.json({ message: 'පන්තිය සොයාගැනීමට නොහැක.' }, { status: 404 });
    }

    return NextResponse.json(
      { message: 'පන්තිය ඉවත් කරන ලදී!' },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  } catch (error) {
    console.error('Classes DELETE Error:', error);
    return NextResponse.json({ message: 'දෝෂයක් මතු විය.' }, { status: 500 });
  }
}