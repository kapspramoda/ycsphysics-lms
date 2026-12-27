import { NextResponse } from 'next/server';
import { getSessionFromRequest } from '@/lib/auth';

const isRoute = (pathname, base) => pathname === base || pathname.startsWith(`${base}/`);

// පරණ one-off migration/script routes සම්පූර්ණයෙන්ම block කිරීම
const BLOCKED_LEGACY_APIS = [
  '/api/update-centers',
  '/api/add-2027',
  '/api/add-students',
  '/api/add-test',
  '/api/fource-update',
];

const ADMIN_ONLY_PAGES = [
  '/admin/students',
  '/admin/classes',
  '/admin/videos',
  '/admin/tutes',
  '/admin/questions',
];

const STUDENT_PROTECTED_PAGES = [
  '/dashboard',
  '/videos',
  '/paper-discussion',
  '/tutes',
  '/marking',
  '/exam',
  '/settings',
];

function jsonError(message, status) {
  return NextResponse.json({ message }, { status });
}

export async function middleware(req) {
  const { pathname } = req.nextUrl;
  const method = req.method.toUpperCase();

  // === A. API Routes ආරක්ෂාව ===
  if (pathname.startsWith('/api/')) {
    if (BLOCKED_LEGACY_APIS.some((route) => isRoute(pathname, route))) {
      return jsonError('Not Found', 404);
    }

    // Public endpoints
    if (isRoute(pathname, '/api/login') && method === 'POST') return NextResponse.next();
    if (isRoute(pathname, '/api/admin-login') && method === 'POST') return NextResponse.next();
    if (isRoute(pathname, '/api/logout') && method === 'POST') return NextResponse.next();
    if (isRoute(pathname, '/api/auth/me') && method === 'GET') return NextResponse.next();
    if (isRoute(pathname, '/api/forgot-password') && method === 'POST') return NextResponse.next();
    if (isRoute(pathname, '/api/classes') && method === 'GET') return NextResponse.next();
    if (isRoute(pathname, '/api/settings') && method === 'GET') return NextResponse.next();

    const session = await getSessionFromRequest(req);
    if (!session) {
      return jsonError('කරුණාකර පළමුව පද්ධතියට පිවිසෙන්න.', 401);
    }

    const isAdmin = session.role === 'Admin';
    const isStaff = session.role === 'Admin' || session.role === 'Editor';

    if (isRoute(pathname, '/api/admin') || isRoute(pathname, '/api/register')) {
      return isAdmin ? NextResponse.next() : jsonError('අවසර නොමැත.', 403);
    }

    if (isRoute(pathname, '/api/forgot-password')) {
      return isAdmin ? NextResponse.next() : jsonError('අවසර නොමැත.', 403);
    }

    if (isRoute(pathname, '/api/classes')) {
      return isAdmin ? NextResponse.next() : jsonError('අවසර නොමැත.', 403);
    }

    if (isRoute(pathname, '/api/centers')) {
      if (method === 'GET') return isStaff ? NextResponse.next() : jsonError('අවසර නොමැත.', 403);
      return isAdmin ? NextResponse.next() : jsonError('අවසර නොමැත.', 403);
    }

    if (isRoute(pathname, '/api/users')) {
      if (method === 'GET') return isStaff ? NextResponse.next() : jsonError('අවසර නොමැත.', 403);
      return isAdmin ? NextResponse.next() : jsonError('අවසර නොමැත.', 403);
    }

    if (
      isRoute(pathname, '/api/videos') ||
      isRoute(pathname, '/api/tutes') ||
      isRoute(pathname, '/api/questions') ||
      isRoute(pathname, '/api/notifications')
    ) {
      if (method === 'GET') return NextResponse.next();
      return isAdmin ? NextResponse.next() : jsonError('අවසර නොමැත.', 403);
    }

    if (isRoute(pathname, '/api/attendance') || isRoute(pathname, '/api/marks')) {
      if (method === 'GET') return NextResponse.next();
      return isStaff ? NextResponse.next() : jsonError('අවසර නොමැත.', 403);
    }

    return NextResponse.next();
  }

  // === B. Admin Login Page (වෙනම page එක ඉවත් කර මුල් පිටුවට හරවයි) ===
  if (isRoute(pathname, '/admin/login')) {
    const session = await getSessionFromRequest(req);
    if (session && (session.role === 'Admin' || session.role === 'Editor')) {
      return NextResponse.redirect(new URL('/admin', req.url));
    }
    return NextResponse.redirect(new URL('/', req.url));
  }

  // === C. Admin Panel Pages ===
  if (isRoute(pathname, '/admin')) {
    const session = await getSessionFromRequest(req);
    if (!session || (session.role !== 'Admin' && session.role !== 'Editor')) {
      return NextResponse.redirect(new URL('/', req.url));
    }
    if (ADMIN_ONLY_PAGES.some((route) => isRoute(pathname, route)) && session.role !== 'Admin') {
      return NextResponse.redirect(new URL('/admin', req.url));
    }
    return NextResponse.next();
  }

  // === D. Student Portal Pages ===
  if (STUDENT_PROTECTED_PAGES.some((route) => isRoute(pathname, route))) {
    const session = await getSessionFromRequest(req);
    if (!session) {
      return NextResponse.redirect(new URL('/', req.url));
    }
    return NextResponse.next();
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/admin/:path*',
    '/dashboard/:path*',
    '/videos/:path*',
    '/paper-discussion/:path*',
    '/tutes/:path*',
    '/marking/:path*',
    '/exam/:path*',
    '/settings/:path*',
    '/api/:path*',
  ],
};