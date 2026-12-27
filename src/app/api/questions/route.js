import { NextResponse } from 'next/server';
import connectToDatabase from '@/lib/mongodb';
import mongoose from 'mongoose';
import { requireRole } from '@/lib/auth';

export const dynamic = 'force-dynamic';

const QuestionSchema = new mongoose.Schema({
  paperName: { type: String, required: true, trim: true },
  alYear: { type: String, required: true, trim: true },
  text: { type: String, required: true, trim: true },
  options: { type: [String], required: true },
  correctAnswer: { type: Number, required: true },
  isVisible: { type: Boolean, default: true },
  date: { type: Date, default: Date.now },
}, { strict: false });

QuestionSchema.index({ alYear: 1, isVisible: 1, date: 1 });
QuestionSchema.index({ paperName: 1, alYear: 1 });

const UserSchema = new mongoose.Schema({
  alYear: String,
  status: { type: String, default: 'Active' },
}, { strict: false });

const Question = mongoose.models.Question || mongoose.model('Question', QuestionSchema);
const User = mongoose.models.User || mongoose.model('User', UserSchema);

const NO_STORE_HEADERS = { 'Cache-Control': 'private, no-store' };

function validateQuestionPayload(body) {
  const paperName = String(body?.paperName || '').trim().slice(0, 150);
  const alYear = String(body?.alYear || '').trim().slice(0, 30);
  const text = String(body?.text || '').trim().slice(0, 4000);
  const options = Array.isArray(body?.options)
    ? body.options.map((o) => String(o ?? '').trim()).filter(Boolean)
    : [];
  const correctAnswer = Number(body?.correctAnswer);

  if (!paperName || !alYear || !text) {
    return { error: 'ප්‍රශ්න පත්‍රයේ නම, කණ්ඩායම සහ ප්‍රශ්නය අනිවාර්ය වේ.' };
  }
  if (options.length < 2 || options.length > 10) {
    return { error: 'පිළිතුරු විකල්ප 2ත් 10ත් අතර තිබිය යුතුය.' };
  }
  if (!Number.isInteger(correctAnswer) || correctAnswer < 0 || correctAnswer >= options.length) {
    return { error: 'වලංගු නිවැරදි පිළිතුරු අංකයක් තෝරන්න.' };
  }
  return { paperName, alYear, text, options, correctAnswer };
}

export async function POST(req) {
  try {
    const { errorResponse } = await requireRole(req, ['Admin']);
    if (errorResponse) return errorResponse;

    const body = await req.json().catch(() => null);
    const parsed = validateQuestionPayload(body);
    if (parsed.error) {
      return NextResponse.json({ message: parsed.error }, { status: 400 });
    }

    await connectToDatabase();
    await new Question({ ...parsed, isVisible: true }).save();

    return NextResponse.json(
      { message: 'ප්‍රශ්නය එක් කළා!' },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  } catch (error) {
    console.error('Questions POST Error:', error);
    return NextResponse.json({ message: 'දෝෂයකි.' }, { status: 500 });
  }
}

export async function GET(req) {
  try {
    const { session, errorResponse } = await requireRole(req, ['Admin', 'Editor', 'Student']);
    if (errorResponse) return errorResponse;

    const { searchParams } = new URL(req.url);
    const year = String(searchParams.get('year') || 'All').trim();
    const wantsAdminView = searchParams.get('admin') === 'true';

    await connectToDatabase();

    if (wantsAdminView) {
      if (session.role !== 'Admin') {
        return NextResponse.json({ message: 'අවසර නොමැත.' }, { status: 403 });
      }
      const adminQuery = (year && year !== 'All')
        ? { $or: [{ alYear: year }, { alYear: 'All' }] }
        : {};
      const questions = await Question.find(adminQuery).sort({ date: 1 }).lean();
      return NextResponse.json({ questions }, { status: 200, headers: NO_STORE_HEADERS });
    }

    if (session.role === 'Admin' || session.role === 'Editor') {
      const staffQuery = { isVisible: { $ne: false } };
      if (year && year !== 'All') {
        staffQuery.$or = [{ alYear: year }, { alYear: 'All' }];
      }
      const projection = session.role === 'Admin' ? {} : { correctAnswer: 0 };
      const questions = await Question.find(staffQuery, projection).sort({ date: 1 }).lean();
      return NextResponse.json({ questions }, { status: 200, headers: NO_STORE_HEADERS });
    }

    if (!mongoose.Types.ObjectId.isValid(session.sub)) {
      return NextResponse.json({ message: 'වලංගු නොවන සැසියකි.' }, { status: 401 });
    }
    const liveUser = await User.findById(session.sub, { status: 1, alYear: 1 }).lean();
    if (!liveUser || liveUser.status === 'Inactive') {
      return NextResponse.json(
        { message: 'ඔබගේ ගිණුම අක්‍රිය කර ඇත. කරුණාකර පන්ති භාරව කටයුතු කරන්නා අමතන්න.' },
        { status: 403 }
      );
    }

    const studentYear = String(liveUser.alYear || '').trim();
    const studentQuery = {
      isVisible: { $ne: false },
      ...(studentYear
        ? { $or: [{ alYear: studentYear }, { alYear: 'All' }] }
        : { alYear: 'All' }),
    };

    const questions = await Question.find(studentQuery, { correctAnswer: 0 })
      .sort({ date: 1 })
      .lean();

    return NextResponse.json({ questions }, { status: 200, headers: NO_STORE_HEADERS });
  } catch (error) {
    console.error('Questions GET Error:', error);
    return NextResponse.json({ message: 'දෝෂයකි.' }, { status: 500 });
  }
}

export async function PUT(req) {
  try {
    const { errorResponse } = await requireRole(req, ['Admin']);
    if (errorResponse) return errorResponse;

    const body = await req.json().catch(() => null);
    const id = String(body?.id || '').trim();
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ message: 'වැරදි Question ID එකකි.' }, { status: 400 });
    }

    const parsed = validateQuestionPayload(body);
    if (parsed.error) {
      return NextResponse.json({ message: parsed.error }, { status: 400 });
    }

    await connectToDatabase();
    const updated = await Question.findByIdAndUpdate(id, { $set: parsed }, { new: true });
    if (!updated) {
      return NextResponse.json({ message: 'ප්‍රශ්නය සොයාගැනීමට නොහැක.' }, { status: 404 });
    }

    return NextResponse.json(
      { message: 'ප්‍රශ්නය යාවත්කාලීන කළා!' },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  } catch (error) {
    console.error('Questions PUT Error:', error);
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
      return NextResponse.json({ message: 'වැරදි Question ID එකකි.' }, { status: 400 });
    }

    await connectToDatabase();

    // Edit backward-compatibility (isEdit: true)
    if (body?.isEdit) {
      const parsed = validateQuestionPayload(body);
      if (parsed.error) {
        return NextResponse.json({ message: parsed.error }, { status: 400 });
      }
      const updated = await Question.findByIdAndUpdate(id, { $set: parsed }, { new: true });
      if (!updated) {
        return NextResponse.json({ message: 'ප්‍රශ්නය සොයාගැනීමට නොහැක.' }, { status: 404 });
      }
      return NextResponse.json(
        { message: 'ප්‍රශ්නය යාවත්කාලීන කළා!' },
        { status: 200, headers: NO_STORE_HEADERS }
      );
    }

    const updated = await Question.findByIdAndUpdate(
      id,
      { $set: { isVisible: Boolean(body?.isVisible) } },
      { new: true }
    );
    if (!updated) {
      return NextResponse.json({ message: 'ප්‍රශ්නය සොයාගැනීමට නොහැක.' }, { status: 404 });
    }

    return NextResponse.json(
      { message: 'යාවත්කාලීන විය.' },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  } catch (error) {
    console.error('Questions PATCH Error:', error);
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
      return NextResponse.json({ message: 'වැරදි Question ID එකකි.' }, { status: 400 });
    }

    await connectToDatabase();
    const deleted = await Question.findByIdAndDelete(id);
    if (!deleted) {
      return NextResponse.json({ message: 'ප්‍රශ්නය සොයාගැනීමට නොහැක.' }, { status: 404 });
    }

    return NextResponse.json(
      { message: 'ප්‍රශ්නය මකා දැමුවා.' },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  } catch (error) {
    console.error('Questions DELETE Error:', error);
    return NextResponse.json({ message: 'දෝෂයකි.' }, { status: 500 });
  }
}