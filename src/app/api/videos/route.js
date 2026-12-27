import { NextResponse } from 'next/server';
import connectToDatabase from '@/lib/mongodb';
import mongoose from 'mongoose';
import { requireRole } from '@/lib/auth';

export const dynamic = 'force-dynamic';

const VideoSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  youtubeId: { type: String, required: true, trim: true },
  videoType: { type: String, default: 'Lesson', trim: true },
  classTypes: { type: [String], default: [] },
  alYears: { type: [String], default: [] },
  lessonName: { type: String, default: '', trim: true },
  tuteUrl: { type: String, default: '', trim: true },
  isVisible: { type: Boolean, default: true },
  isPrivate: { type: Boolean, default: false },
  allowedStudents: { type: [String], default: [] },
  date: { type: Date, default: Date.now },
}, { strict: false });

VideoSchema.index({ isVisible: 1, alYears: 1, date: -1 });
VideoSchema.index({ videoType: 1, isVisible: 1, date: -1 });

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

const Video = mongoose.models.Video || mongoose.model('Video', VideoSchema);
const User = mongoose.models.User || mongoose.model('User', UserSchema);

const NO_STORE_HEADERS = { 'Cache-Control': 'private, no-store' };
const ALLOWED_YT_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'youtu.be',
  'www.youtu.be',
  'youtube-nocookie.com',
  'www.youtube-nocookie.com',
]);

function extractYouTubeId(rawUrl) {
  if (typeof rawUrl !== 'string') return null;
  let parsed;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return null;
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;

  const host = parsed.hostname.toLowerCase();
  if (!ALLOWED_YT_HOSTS.has(host)) return null;

  let candidate = null;
  if (host === 'youtu.be' || host === 'www.youtu.be') {
    candidate = parsed.pathname.split('/').filter(Boolean)[0] || null;
  } else if (parsed.pathname === '/watch') {
    candidate = parsed.searchParams.get('v');
  } else {
    const parts = parsed.pathname.split('/').filter(Boolean);
    if (parts.length >= 2 && ['live', 'shorts', 'embed'].includes(parts[0])) {
      candidate = parts[1];
    }
  }

  return candidate && /^[A-Za-z0-9_-]{11}$/.test(candidate) ? candidate : null;
}

function sanitizeOptionalHttpUrl(rawUrl) {
  if (rawUrl === undefined || rawUrl === null) return '';
  if (typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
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
    const youtubeId = extractYouTubeId(body.url);
    const tuteUrl = sanitizeOptionalHttpUrl(body.tuteUrl);
    const classTypes = cleanStringArray(body.classTypes);
    const alYears = cleanStringArray(body.alYears);
    const videoType = body.videoType === 'PaperDiscussion' ? 'PaperDiscussion' : 'Lesson';
    const isPrivate = Boolean(body.isPrivate);
    const allowedStudents = isPrivate ? cleanStringArray(body.allowedStudents) : [];

    if (!title) {
      return NextResponse.json({ message: 'මාතෘකාව අනිවාර්ය වේ.' }, { status: 400 });
    }
    if (!youtubeId) {
      return NextResponse.json({ message: 'කරුණාකර නිවැරදි YouTube ලින්ක් එකක් ලබා දෙන්න.' }, { status: 400 });
    }
    if (tuteUrl === null) {
      return NextResponse.json({ message: 'කරුණාකර නිවැරදි PDF ලින්ක් එකක් (https://) ලබා දෙන්න.' }, { status: 400 });
    }
    if (classTypes.length === 0 || alYears.length === 0) {
      return NextResponse.json({ message: 'අවම වශයෙන් එක් පන්ති වර්ගයක් සහ වර්ෂයක්/ශ්‍රේණියක් තෝරන්න.' }, { status: 400 });
    }

    await connectToDatabase();

    const newVideo = new Video({
      title,
      youtubeId,
      videoType,
      classTypes,
      alYears,
      lessonName: String(body.lessonName || '').trim(),
      tuteUrl,
      isVisible: true,
      isPrivate,
      allowedStudents,
    });

    await newVideo.save();
    return NextResponse.json(
      { message: 'වීඩියෝව සාර්ථකව එකතු කරන ලදී! ✅' },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  } catch (error) {
    console.error('Video POST Error:', error);
    return NextResponse.json({ message: 'දෝෂයක් මතු විය.' }, { status: 500 });
  }
}

export async function GET(req) {
  try {
    const { session, errorResponse } = await requireRole(req, ['Admin', 'Editor', 'Student']);
    if (errorResponse) return errorResponse;

    const { searchParams } = new URL(req.url);
    const year = String(searchParams.get('year') || 'All').trim();
    const videoType = String(searchParams.get('videoType') || '').trim();
    const wantsAdminView = searchParams.get('admin') === 'true';

    await connectToDatabase();

    // Admin management view (Admin role එකට පමණයි)
    if (wantsAdminView) {
      if (session.role !== 'Admin') {
        return NextResponse.json({ message: 'අවසර නොමැත.' }, { status: 403 });
      }
      const adminQuery = {};
      if (year && year !== 'All') adminQuery.alYears = year;
      if (videoType === 'Lesson' || videoType === 'PaperDiscussion') {
        adminQuery.videoType = videoType;
      }
      const videos = await Video.find(adminQuery).sort({ date: -1 }).lean();
      return NextResponse.json({ videos }, { status: 200, headers: NO_STORE_HEADERS });
    }

    // Admin හෝ Editor සාමාන්‍ය preview view
    if (session.role === 'Admin' || session.role === 'Editor') {
      const staffQuery = { isVisible: { $ne: false } };
      if (year && year !== 'All') staffQuery.alYears = year;
      if (videoType === 'Lesson' || videoType === 'PaperDiscussion') {
        staffQuery.videoType = videoType;
      }
      const projection = session.role === 'Admin' ? {} : { allowedStudents: 0 };
      const videos = await Video.find(staffQuery, projection).sort({ date: -1 }).lean();
      return NextResponse.json({ videos }, { status: 200, headers: NO_STORE_HEADERS });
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

    if (videoType === 'Lesson' || videoType === 'PaperDiscussion') {
      andConditions.push({ videoType });
    }

    // allowedStudents කිසිවිටෙක Student browser/app එකට යවන්නේ නැත
    const videos = await Video.find({ $and: andConditions }, { allowedStudents: 0 })
      .sort({ date: -1 })
      .lean();

    return NextResponse.json({ videos }, { status: 200, headers: NO_STORE_HEADERS });
  } catch (error) {
    console.error('Video GET Error:', error);
    return NextResponse.json({ message: 'දෝෂයක් මතු විය.' }, { status: 500 });
  }
}

export async function PATCH(req) {
  try {
    const { errorResponse } = await requireRole(req, ['Admin']);
    if (errorResponse) return errorResponse;

    const body = await req.json().catch(() => null);
    const id = String(body?.id || '').trim();
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ message: 'වැරදි Video ID එකකි.' }, { status: 400 });
    }

    await connectToDatabase();
    const updated = await Video.findByIdAndUpdate(
      id,
      { $set: { isVisible: Boolean(body.isVisible) } },
      { new: true }
    );
    if (!updated) {
      return NextResponse.json({ message: 'වීඩියෝව සොයාගැනීමට නොහැක.' }, { status: 404 });
    }

    return NextResponse.json(
      { message: 'සාර්ථකව යාවත්කාලීන විය.' },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  } catch (error) {
    console.error('Video PATCH Error:', error);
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
      return NextResponse.json({ message: 'වැරදි Video ID එකකි.' }, { status: 400 });
    }

    const title = String(body.title || '').trim();
    const youtubeId = extractYouTubeId(body.url);
    const tuteUrl = sanitizeOptionalHttpUrl(body.tuteUrl);
    const classTypes = cleanStringArray(body.classTypes);
    const alYears = cleanStringArray(body.alYears);
    const videoType = body.videoType === 'PaperDiscussion' ? 'PaperDiscussion' : 'Lesson';
    const isPrivate = Boolean(body.isPrivate);
    const allowedStudents = isPrivate ? cleanStringArray(body.allowedStudents) : [];

    if (!title) {
      return NextResponse.json({ message: 'මාතෘකාව අනිවාර්ය වේ.' }, { status: 400 });
    }
    if (!youtubeId) {
      return NextResponse.json({ message: 'කරුණාකර නිවැරදි YouTube ලින්ක් එකක් ලබා දෙන්න.' }, { status: 400 });
    }
    if (tuteUrl === null) {
      return NextResponse.json({ message: 'කරුණාකර නිවැරදි PDF ලින්ක් එකක් (https://) ලබා දෙන්න.' }, { status: 400 });
    }
    if (classTypes.length === 0 || alYears.length === 0) {
      return NextResponse.json({ message: 'අවම වශයෙන් එක් පන්ති වර්ගයක් සහ වර්ෂයක්/ශ්‍රේණියක් තෝරන්න.' }, { status: 400 });
    }

    await connectToDatabase();

    const updated = await Video.findByIdAndUpdate(
      id,
      {
        $set: {
          title,
          youtubeId,
          videoType,
          classTypes,
          alYears,
          lessonName: String(body.lessonName || '').trim(),
          tuteUrl,
          isPrivate,
          allowedStudents,
        },
      },
      { new: true, strict: false }
    );

    if (!updated) {
      return NextResponse.json({ message: 'වීඩියෝව සොයාගැනීමට නොහැක.' }, { status: 404 });
    }

    return NextResponse.json(
      { message: 'වීඩියෝව සාර්ථකව යාවත්කාලීන කරන ලදී! ✅' },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  } catch (error) {
    console.error('Video PUT Error:', error);
    return NextResponse.json({ message: 'දෝෂයක් මතු විය.' }, { status: 500 });
  }
}

export async function DELETE(req) {
  try {
    const { errorResponse } = await requireRole(req, ['Admin']);
    if (errorResponse) return errorResponse;

    const { searchParams } = new URL(req.url);
    let id = String(searchParams.get('id') || '').trim();
    if (!id) {
      const body = await req.json().catch(() => null);
      id = String(body?.id || '').trim();
    }

    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ message: 'මකා දැමීමට අදාළ නිවැරදි වීඩියෝ ID එකක් නොමැත.' }, { status: 400 });
    }

    await connectToDatabase();
    const deleted = await Video.findByIdAndDelete(id);
    if (!deleted) {
      return NextResponse.json({ message: 'වීඩියෝව සොයාගැනීමට නොහැක.' }, { status: 404 });
    }

    return NextResponse.json(
      { message: 'වීඩියෝව සාර්ථකව මකා දමන ලදී! 🗑️' },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  } catch (error) {
    console.error('Video DELETE Error:', error);
    return NextResponse.json({ message: 'දෝෂයක් මතු විය.' }, { status: 500 });
  }
}