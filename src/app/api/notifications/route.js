import { NextResponse } from 'next/server';
import connectToDatabase from '@/lib/mongodb';
import mongoose from 'mongoose';
import { requireRole } from '@/lib/auth';

export const dynamic = 'force-dynamic';

const NotificationSchema = new mongoose.Schema({
  message: { type: String, required: true, trim: true },
  alYear: { type: String, required: true, trim: true },
  date: { type: Date, default: Date.now },
}, { strict: false });

NotificationSchema.index({ alYear: 1, date: -1 });

const UserSchema = new mongoose.Schema({
  alYear: String,
  status: { type: String, default: 'Active' },
}, { strict: false });

const Notification = mongoose.models.Notification || mongoose.model('Notification', NotificationSchema);
const User = mongoose.models.User || mongoose.model('User', UserSchema);

const NO_STORE_HEADERS = { 'Cache-Control': 'private, no-store' };

export async function POST(req) {
  try {
    const { errorResponse } = await requireRole(req, ['Admin']);
    if (errorResponse) return errorResponse;

    const body = await req.json().catch(() => null);
    const message = String(body?.message || '').trim().slice(0, 2000);
    const alYear = String(body?.alYear || 'All').trim().slice(0, 30) || 'All';

    if (!message) {
      return NextResponse.json({ success: false, message: 'කරුණාකර පණිවිඩය ඇතුළත් කරන්න.' }, { status: 400 });
    }

    await connectToDatabase();
    await new Notification({ message, alYear }).save();

    return NextResponse.json(
      { success: true, message: 'පණිවිඩය සාර්ථකව යවන ලදී!' },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  } catch (error) {
    console.error('Notifications POST Error:', error);
    return NextResponse.json({ success: false, message: 'දෝෂයක් මතු විය.' }, { status: 500 });
  }
}

export async function GET(req) {
  try {
    const { session, errorResponse } = await requireRole(req, ['Admin', 'Editor', 'Student']);
    if (errorResponse) return errorResponse;

    const { searchParams } = new URL(req.url);
    const year = String(searchParams.get('year') || 'All').trim();

    await connectToDatabase();

    let query = {};
    if (session.role === 'Student') {
      if (!mongoose.Types.ObjectId.isValid(session.sub)) {
        return NextResponse.json({ message: 'වලංගු නොවන සැසියකි.' }, { status: 401 });
      }
      const liveUser = await User.findById(session.sub, { status: 1, alYear: 1 }).lean();
      if (!liveUser || liveUser.status === 'Inactive') {
        return NextResponse.json(
          { message: 'ඔබගේ ගිණුම අක්‍රිය කර ඇත.' },
          { status: 403 }
        );
      }
      const studentYear = String(liveUser.alYear || '').trim();
      query = studentYear
        ? { $or: [{ alYear: studentYear }, { alYear: 'All' }] }
        : { alYear: 'All' };
    } else {
      query = (year && year !== 'All')
        ? { $or: [{ alYear: year }, { alYear: 'All' }] }
        : {};
    }

    const notifications = await Notification.find(query).sort({ date: -1 }).lean();
    const notification = notifications.length > 0 ? notifications[0] : null;

    return NextResponse.json(
      { notification, notifications },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  } catch (error) {
    console.error('Notifications GET Error:', error);
    return NextResponse.json({ success: false, message: 'දෝෂයක් මතු විය.' }, { status: 500 });
  }
}

export async function DELETE(req) {
  try {
    const { errorResponse } = await requireRole(req, ['Admin']);
    if (errorResponse) return errorResponse;

    const body = await req.json().catch(() => null);
    const id = String(body?.id || '').trim();
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ message: 'වැරදි Notification ID එකකි.' }, { status: 400 });
    }

    await connectToDatabase();
    const deleted = await Notification.findByIdAndDelete(id);
    if (!deleted) {
      return NextResponse.json({ message: 'පණිවිඩය සොයාගැනීමට නොහැක.' }, { status: 404 });
    }

    return NextResponse.json(
      { message: 'පණිවිඩය සාර්ථකව ඉවත් කළා.' },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  } catch (error) {
    console.error('Notifications DELETE Error:', error);
    return NextResponse.json({ message: 'දෝෂයකි.' }, { status: 500 });
  }
}