import { NextResponse } from 'next/server';

export async function POST(request: Request) {
    const body = await request.json();
    const { username, password } = body;

    if (username === 'clinicalucrativa' && password === 'clinic@2025') {
        const res = NextResponse.json({ success: true });
        res.cookies.set('auth_token', 'authenticated', {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            maxAge: 60 * 60 * 24 * 7,
            path: '/',
        });
        return res;
    }

    return NextResponse.json({ success: false }, { status: 401 });
}
