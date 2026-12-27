import { NextResponse } from 'next/server';
import connectToDatabase from '@/lib/mongodb';
import mongoose from 'mongoose';
import { requireRole } from '@/lib/auth';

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

const Mark = mongoose.models.Mark || mongoose.model('Mark', MarkSchema);
const User = mongoose.models.User || mongoose.model('User', UserSchema);

const NO_STORE_HEADERS = { 'Cache-Control': 'private, no-store' };

export async function GET(req) {
  try {
    const { session, errorResponse } = await requireRole(req, ['Student', 'Admin', 'Editor']);
    if (errorResponse) return errorResponse;

    await connectToDatabase();

    let targetEmail = '';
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
      // Student query param ?email= සම්පූර්ණයෙන් නොසලකා හරියි
      targetEmail = String(liveUser.email || liveUser.username || session.email || '').trim();
    } else {
      const { searchParams } = new URL(req.url);
      targetEmail = String(searchParams.get('email') || '').trim();
      if (!targetEmail) {
        return NextResponse.json({ message: 'Email/Phone is required' }, { status: 400 });
      }
    }

    // 1. සිසුවාගේ සියලුම ලකුණු (Query #1)
    const myMarks = await Mark.find({ email: targetEmail }).sort({ _id: 1 }).lean();
    if (myMarks.length === 0) {
      return NextResponse.json({ marks: [] }, { status: 200, headers: NO_STORE_HEADERS });
    }

    // 2. අදාළ papers වල score arrays එකවර ලබා ගැනීම (Query #2 — N+1 වෙනුවට)
    const uniquePaperConditions = new Map();
    for (const m of myMarks) {
      const yr = String(m.alYear ?? '').trim();
      const key = `${m.paperName}||${yr}`;
      if (!uniquePaperConditions.has(key)) {
        uniquePaperConditions.set(
          key,
          yr
            ? { paperName: m.paperName, alYear: yr }
            : { paperName: m.paperName, alYear: { $in: [null, ''] } }
        );
      }
    }

    // අනෙක් ළමයින්ගේ email/name DB එකෙන් ගන්නේම නැත (score පමණි)
    const allPaperRows = await Mark.find(
      { $or: Array.from(uniquePaperConditions.values()) },
      { paperName: 1, alYear: 1, score: 1, _id: 0 }
    ).lean();

    const scoresByPaper = new Map();
    for (const row of allPaperRows) {
      const yr = String(row.alYear ?? '').trim();
      const key = `${row.paperName}||${yr}`;
      let list = scoresByPaper.get(key);
      if (!list) {
        list = [];
        scoresByPaper.set(key, list);
      }
      const numScore = Number(row.score);
      if (Number.isFinite(numScore)) {
        list.push(numScore);
      }
    }

    for (const list of scoresByPaper.values()) {
      list.sort((a, b) => b - a);
    }

    const enhancedMarks = myMarks.map((mark) => {
      const yr = String(mark.alYear ?? '').trim();
      const key = `${mark.paperName}||${yr}`;
      const scores = scoresByPaper.get(key) || [];
      const myScore = Number(mark.score);
      const highestScore = scores.length > 0 ? scores[0] : (Number.isFinite(myScore) ? myScore : 0);
      // Tie-aware competition rank (උදා: 95, 95, 90 -> 1, 1, 3)
      const rank = Number.isFinite(myScore) && scores.length > 0
        ? scores.filter((s) => s > myScore).length + 1
        : '-';

      return {
        ...mark,
        highestScore,
        rank,
        totalStudents: scores.length,
      };
    });

    return NextResponse.json({ marks: enhancedMarks }, { status: 200, headers: NO_STORE_HEADERS });
  } catch (error) {
    console.error('My Marks GET Error:', error);
    return NextResponse.json({ message: 'දෝෂයක් මතු විය.' }, { status: 500 });
  }
}