import { NextResponse } from 'next/server';
import { clearSessionCookie } from '@/lib/auth';

export async function POST(req) {
  const response = NextResponse.json({ message: 'Logout සාර්ථකයි.' }, { status: 200 });
  return clearSessionCookie(response, req);
}