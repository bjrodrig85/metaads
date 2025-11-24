import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
    const authCookie = request.cookies.get('auth_token');
    const { pathname } = request.nextUrl;

    if (pathname === '/login' && authCookie) {
        return NextResponse.redirect(new URL('/', request.url));
    }

    if (pathname !== '/login' && !authCookie && !pathname.startsWith('/api')) {
        return NextResponse.redirect(new URL('/login', request.url));
    }

    // Admin check for /ai-analysis and /admin
    if (pathname.startsWith('/ai-analysis') || pathname.startsWith('/admin')) {
        if (!authCookie) {
            return NextResponse.redirect(new URL('/login', request.url));
        }
        try {
            const session = JSON.parse(authCookie.value);
            if (session.role !== 'admin') {
                return NextResponse.redirect(new URL('/', request.url));
            }
        } catch (e) {
            return NextResponse.redirect(new URL('/login', request.url));
        }
    }

    return NextResponse.next();
}

export const config = {
    matcher: ['/((?!_next/static|_next/image|favicon.ico|api/login).*)'],
};
