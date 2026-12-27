import { NextResponse } from 'next/server';
import connectToDatabase from '@/lib/mongodb';
import mongoose from 'mongoose';
import { getSessionFromRequest } from '@/lib/auth';

export const dynamic = 'force-dynamic';

const UserSchema = new mongoose.Schema({
  activeSessionId: { type: String, default: '' },
  status: { type: String, default: 'Active' },
}, { strict: false });

const User = mongoose.models.User || mongoose.model('User', UserSchema);

const NO_STORE_HEADERS = { 'Cache-Control': 'private, no-store' };

export async function GET(req) {
  const session = await getSessionFromRequest(req);
  if (!session) {
    return NextResponse.json(
      { authenticated: false, user: null },
      { status: 401, headers: NO_STORE_HEADERS }
    );
  }

  // Student කෙනෙක් නම් Single-Device Session + Active Status check කිරීම
if (session.role === 'Student' && session.sub) {
    try {
      await connectToDatabase();
      const dbUser = await User.collection.findOne(
        { _id: new mongoose.Types.ObjectId(session.sub) },
        { projection: { activeSessionId: 1, status: 1 } }
      );

      if (!dbUser || dbUser.status === 'Inactive') {
        return NextResponse.json(
          { authenticated: false, user: null, code: 'ACCOUNT_INACTIVE' },
          { status: 401, headers: NO_STORE_HEADERS }
        );
      }

      if (dbUser.activeSessionId && dbUser.activeSessionId !== session.sid) {
        return NextResponse.json(
          {
            authenticated: false,
            user: null,
            code: 'SESSION_REPLACED',
            message: 'වෙනත් උපාංගයකින් (Device) ඔබගේ ගිණුමට ඇතුළු වී ඇත.',
          },
          { status: 401, headers: NO_STORE_HEADERS }
        );
      }
    } catch (error) {
      console.error('Session verify DB check error:', error);
    }
  }

  return NextResponse.json(
    {
      authenticated: true,
      user: {
        id: session.sub,
        name: session.name,
        email: session.email,
        role: session.role,
        alYear: session.alYear,
        center: session.center,
        studentId: session.studentId,
        classTypes: session.classTypes,
      },
    },
    { status: 200, headers: NO_STORE_HEADERS }
  );
}