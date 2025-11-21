import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
    const authCookie = request.cookies.get('auth_token');
    const { pathname } = request.nextUrl;

    // If trying to access login page while authenticated, redirect to dashboard
    if (pathname === '/login' && authCookie) {
        return NextResponse.redirect(new URL('/', request.url));
    }

    // If trying to access protected routes while not authenticated, redirect to login
    if (pathname !== '/login' && !authCookie && !pathname.startsWith('/api')) {
        return NextResponse.redirect(new URL('/login', request.url));
    }

    return NextResponse.next();
}

export const config = {
    matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
