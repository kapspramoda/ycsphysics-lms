import { NextResponse } from 'next/server';
import connectToDatabase from '@/lib/mongodb';
import mongoose from 'mongoose';
import { requireRole } from '@/lib/auth';
import { checkRateLimit, recordFailedAttempt } from '@/lib/rateLimit';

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

const MarkSchema = new mongoose.Schema({
  email: { type: String, required: true, trim: true },
  paperName: { type: String, required: true, trim: true },
  score: { type: Number, required: true },
  examType: { type: String, default: 'Physical', trim: true },
  alYear: { type: String, default: '', trim: true },
  date: { type: Date, default: Date.now },
}, { strict: false });

const UserSchema = new mongoose.Schema({
  email: { type: String },
  username: { type: String },
  alYear: { type: String, default: '' },
  status: { type: String, default: 'Active' },
}, { strict: false });

const Question = mongoose.models.Question || mongoose.model('Question', QuestionSchema);
const Mark = mongoose.models.Mark || mongoose.model('Mark', MarkSchema);
const User = mongoose.models.User || mongoose.model('User', UserSchema);

const NO_STORE_HEADERS = { 'Cache-Control': 'private, no-store' };

export async function POST(req) {
  try {
    const { session, errorResponse } = await requireRole(req, ['Student', 'Admin', 'Editor']);
    if (errorResponse) return errorResponse;

    const rateKey = `exam-submit:${session.sub}`;
    const rate = checkRateLimit(rateKey, 10, 60 * 1000);
    if (rate.blocked) {
      return NextResponse.json(
        { message: 'ඉල්ලීම් ගණන වැඩි වී ඇත. කරුණාකර මොහොතකින් නැවත උත්සාහ කරන්න.' },
        { status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } }
      );
    }

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ message: 'වලංගු පිළිතුරු දත්ත ලබා දෙන්න.' }, { status: 400 });
    }

    const rawAnswers = body.answers && typeof body.answers === 'object' && !Array.isArray(body.answers)
      ? body.answers
      : {};
    const requestedPaperName = typeof body.paperName === 'string' ? body.paperName.trim().slice(0, 150) : '';

    await connectToDatabase();

    let query = { isVisible: { $ne: false } };
    let studentEmail = '';
    let studentYear = '';

    if (session.role === 'Student') {
      if (!mongoose.Types.ObjectId.isValid(session.sub)) {
        return NextResponse.json({ message: 'වලංගු නොවන සැසියකි.' }, { status: 401 });
      }
      const liveUser = await User.findById(session.sub, {
        status: 1,
        alYear: 1,
        email: 1,
        username: 1,
      }).lean();

      if (!liveUser || liveUser.status === 'Inactive') {
        return NextResponse.json(
          { message: 'ඔබගේ ගිණුම අක්‍රිය කර ඇත. කරුණාකර පන්ති භාරව කටයුතු කරන්නා අමතන්න.' },
          { status: 403 }
        );
      }

      studentEmail = String(liveUser.email || liveUser.username || session.email || '').trim();
      studentYear = String(liveUser.alYear || '').trim();
      query = {
        ...query,
        ...(studentYear
          ? { $or: [{ alYear: studentYear }, { alYear: 'All' }] }
          : { alYear: 'All' }),
      };
    }

    if (requestedPaperName) {
      query.paperName = requestedPaperName;
    }

    const questions = await Question.find(query).sort({ date: 1 }).lean();
    if (!questions.length) {
      return NextResponse.json({ message: 'පරීක්ෂා කිරීමට ප්‍රශ්න පත්‍රයක් සොයාගැනීමට නොහැක.' }, { status: 404 });
    }

    recordFailedAttempt(rateKey, 60 * 1000);

    let score = 0;
    const results = questions.map((q) => {
      const qId = String(q._id);
      const optionCount = Array.isArray(q.options) ? q.options.length : 0;
      const correctAnswerNum = Number(q.correctAnswer);
      const hasValidCorrect = Number.isInteger(correctAnswerNum) && correctAnswerNum >= 0 && correctAnswerNum < optionCount;

      const rawUserAnswer = Object.prototype.hasOwnProperty.call(rawAnswers, qId)
        ? rawAnswers[qId]
        : undefined;
      const userAnswerNum = rawUserAnswer === undefined || rawUserAnswer === null || rawUserAnswer === ''
        ? null
        : Number(rawUserAnswer);
      const isValidUserAnswer = userAnswerNum !== null && Number.isInteger(userAnswerNum) && userAnswerNum >= 0 && userAnswerNum < optionCount;

      const isUnanswered = !isValidUserAnswer;
      const isCorrect = !isUnanswered && hasValidCorrect && userAnswerNum === correctAnswerNum;
      if (isCorrect) score += 1;

      return {
        questionId: qId,
        userAnswer: isValidUserAnswer ? userAnswerNum : null,
        correctAnswer: hasValidCorrect ? correctAnswerNum : null,
        isCorrect,
        isUnanswered,
      };
    });

    const total = questions.length;
    const percentage = Math.round((score / total) * 100);
    const canonicalPaperName = requestedPaperName || String(questions[0]?.paperName || 'Online MCQ Exam').trim();

    let saved = false;
    if (session.role === 'Student' && studentEmail) {
      await new Mark({
        email: studentEmail,
        paperName: canonicalPaperName,
        score: percentage,
        examType: 'Online',
        alYear: studentYear,
        date: new Date(),
      }).save();
      saved = true;
    }

    return NextResponse.json(
      {
        score,
        total,
        percentage,
        paperName: canonicalPaperName,
        saved,
        results,
      },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  } catch (error) {
    console.error('Exam Submit Error:', error);
    return NextResponse.json({ message: 'පිළිතුරු පරීක්ෂා කිරීමේදී දෝෂයක් මතු විය.' }, { status: 500 });
  }
}