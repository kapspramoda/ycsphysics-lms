import { NextResponse } from 'next/server';
import connectToDatabase from '@/lib/mongodb';
import mongoose from 'mongoose';
import { requireRole } from '@/lib/auth';
import { siteConfig } from '@/config/siteConfig';

export const dynamic = 'force-dynamic';

const MarkSchema = new mongoose.Schema({
  email: { type: String, required: true, trim: true },
  paperName: { type: String, required: true, trim: true },
  score: { type: Number, required: true },
  examType: { type: String, default: 'Physical', trim: true },
  alYear: { type: String, default: '', trim: true },
  date: { type: Date, default: Date.now },
}, { strict: false });

MarkSchema.index({ email: 1, date: -1 });
MarkSchema.index({ paperName: 1, alYear: 1, score: -1 });

const Mark = mongoose.models.Mark || mongoose.model('Mark', MarkSchema);

const NO_STORE_HEADERS = { 'Cache-Control': 'private, no-store' };

function parseValidScore(value) {
  const num = Number(value);
  if (value === '' || value === null || value === undefined || !Number.isFinite(num)) {
    return null;
  }
  if (num < 0 || num > 100) return null;
  return num;
}

export async function POST(req) {
  try {
    const { errorResponse } = await requireRole(req, ['Admin', 'Editor']);
    if (errorResponse) return errorResponse;

    const body = await req.json().catch(() => null);
    if (!body) {
      return NextResponse.json({ message: 'වලංගු දත්ත ලබා දෙන්න.' }, { status: 400 });
    }

    const email = String(body.email || '').trim();
    const paperName = String(body.paperName || '').trim();
    const score = parseValidScore(body.score);
    const examType = String(body.examType || 'Physical').trim().slice(0, 30) || 'Physical';
    const defaultCohort = siteConfig.defaultCohorts?.[0] || '';
    const alYear = String(body.alYear || defaultCohort).trim().slice(0, 30);

    if (!email || !paperName || score === null) {
      return NextResponse.json(
        { message: 'සිසුවාගේ අංකය, ප්‍රශ්න පත්‍රයේ නම සහ 0–100 අතර වලංගු ලකුණු අනිවාර්ය වේ.' },
        { status: 400 }
      );
    }

    await connectToDatabase();
    const newMark = new Mark({ email, paperName, score, examType, alYear });
    await newMark.save();

    return NextResponse.json(
      { message: 'ලකුණු සාර්ථකව ඇතුළත් කරන ලදී.' },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  } catch (error) {
    console.error('Marks POST Error:', error);
    return NextResponse.json({ message: 'දෝෂයක් මතු විය.' }, { status: 500 });
  }
}

export async function GET(req) {
  try {
    const { session, errorResponse } = await requireRole(req, ['Admin', 'Editor', 'Student']);
    if (errorResponse) return errorResponse;

    const { searchParams } = new URL(req.url);
    const requestedEmail = String(searchParams.get('email') || '').trim();
    const requestedYear = String(searchParams.get('year') || '').trim();

    await connectToDatabase();

    const query = {};
    if (session.role === 'Student') {
      // Student ට කවදාවත් වෙනත් සිසුවෙකුගේ ලකුණු බැලිය නොහැක (IDOR protection)
      query.email = session.email;
    } else if (requestedEmail) {
      query.email = requestedEmail;
    }

    if (requestedYear && requestedYear !== 'All') {
      query.alYear = requestedYear;
    }

    const marks = await Mark.find(query).sort({ date: -1, _id: -1 }).lean();

    // Student හෝ නිශ්චිත email query එකක් නම් එක් එක් paper එකේ Rank සහ Highest Score ගණනය කිරීම
    if (query.email && marks.length > 0) {
      const paperNames = [...new Set(marks.map((m) => m.paperName).filter(Boolean))];
      const years = [...new Set(marks.map((m) => m.alYear).filter(Boolean))];

      const peerMarks = await Mark.find({
        paperName: { $in: paperNames },
        ...(years.length > 0 ? { alYear: { $in: years } } : {}),
      })
        .select('paperName alYear score')
        .lean();

      const statsByPaper = {};
      peerMarks.forEach((pm) => {
        const key = `${pm.alYear || ''}__${pm.paperName}`;
        if (!statsByPaper[key]) statsByPaper[key] = [];
        statsByPaper[key].push(Number(pm.score || 0));
      });

      Object.keys(statsByPaper).forEach((key) => {
        statsByPaper[key].sort((a, b) => b - a);
      });

      const enrichedMarks = marks.map((m) => {
        const key = `${m.alYear || ''}__${m.paperName}`;
        const scores = statsByPaper[key] || [Number(m.score || 0)];
        const myScore = Number(m.score || 0);
        const rank = scores.findIndex((s) => s <= myScore) + 1;
        return {
          ...m,
          rank: rank > 0 ? rank : 1,
          totalStudents: scores.length,
          highestScore: scores[0] ?? myScore,
        };
      });

      return NextResponse.json({ marks: enrichedMarks }, { status: 200, headers: NO_STORE_HEADERS });
    }

    return NextResponse.json({ marks }, { status: 200, headers: NO_STORE_HEADERS });
  } catch (error) {
    console.error('Marks GET Error:', error);
    return NextResponse.json({ message: 'දෝෂයක් මතු විය.' }, { status: 500 });
  }
}

export async function PATCH(req) {
  try {
    const { errorResponse } = await requireRole(req, ['Admin', 'Editor']);
    if (errorResponse) return errorResponse;

    const body = await req.json().catch(() => null);
    const id = String(body?.id || '').trim();
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ message: 'වැරදි Mark ID එකකි.' }, { status: 400 });
    }

    const updateFields = {};
    if (typeof body.email === 'string' && body.email.trim()) {
      updateFields.email = body.email.trim();
    }
    if (typeof body.paperName === 'string' && body.paperName.trim()) {
      updateFields.paperName = body.paperName.trim();
    }
    if (body.score !== undefined) {
      const score = parseValidScore(body.score);
      if (score === null) {
        return NextResponse.json({ message: 'ලකුණු 0 සහ 100 අතර විය යුතුය.' }, { status: 400 });
      }
      updateFields.score = score;
    }
    if (typeof body.alYear === 'string' && body.alYear.trim()) {
      updateFields.alYear = body.alYear.trim().slice(0, 30);
    }
    if (typeof body.examType === 'string' && body.examType.trim()) {
      updateFields.examType = body.examType.trim().slice(0, 30);
    }

    if (Object.keys(updateFields).length === 0) {
      return NextResponse.json({ message: 'යාවත්කාලීන කිරීමට දත්ත නොමැත.' }, { status: 400 });
    }

    await connectToDatabase();
    const updated = await Mark.findByIdAndUpdate(id, { $set: updateFields }, { new: true });
    if (!updated) {
      return NextResponse.json({ message: 'ලකුණු වාර්තාව සොයාගැනීමට නොහැක.' }, { status: 404 });
    }

    return NextResponse.json(
      { message: 'ලකුණු යාවත්කාලීන විය.' },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  } catch (error) {
    console.error('Marks PATCH Error:', error);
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
      return NextResponse.json({ message: 'වැරදි Mark ID එකකි.' }, { status: 400 });
    }

    await connectToDatabase();
    const deleted = await Mark.findByIdAndDelete(id);
    if (!deleted) {
      return NextResponse.json({ message: 'ලකුණු වාර්තාව සොයාගැනීමට නොහැක.' }, { status: 404 });
    }

    return NextResponse.json(
      { message: 'ලකුණු මකා දැමුවා.' },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  } catch (error) {
    console.error('Marks DELETE Error:', error);
    return NextResponse.json({ message: 'දෝෂයක් මතු විය.' }, { status: 500 });
  }
}