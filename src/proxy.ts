import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { ADMIN_COOKIE, APPLICANT_COOKIE, PROVIDER_COOKIE, verifySessionToken } from '@/lib/server/session';

// Page-level redirects only. API routes verify the session themselves.
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname.startsWith('/admin') && pathname !== '/admin/login') {
    if (!verifySessionToken(request.cookies.get(ADMIN_COOKIE)?.value, 'admin')) {
      return NextResponse.redirect(new URL('/admin/login', request.url));
    }
  }

  if (pathname.startsWith('/provider/dashboard')) {
    if (!verifySessionToken(request.cookies.get(PROVIDER_COOKIE)?.value, 'provider')) {
      return NextResponse.redirect(new URL('/provider/login', request.url));
    }
  }

  // Registration needs a phone login first; already-registered providers go to their dashboard.
  if (pathname === '/provider/register') {
    if (verifySessionToken(request.cookies.get(PROVIDER_COOKIE)?.value, 'provider')) {
      return NextResponse.redirect(new URL('/provider/dashboard', request.url));
    }
    if (!verifySessionToken(request.cookies.get(APPLICANT_COOKIE)?.value, 'applicant')) {
      return NextResponse.redirect(new URL('/provider/login', request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/admin/:path*', '/provider/dashboard/:path*', '/provider/register'],
};
