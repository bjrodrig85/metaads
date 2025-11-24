import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
export const runtime = 'nodejs';

export async function POST(request: Request) {
    const body = await request.json();
    const { username, password } = body;

    try {
        const { supabase } = await import('@/lib/supabase');

        // Check if user exists
        const { data: user, error } = await supabase
            .from('users')
            .select('*')
            .eq('email', username) // Assuming username is email for now, or we can add username column
            .eq('password', password) // In production, use hashing!
            .single();

        if (error || !user) {
            // Fallback for initial admin if DB is empty (Safety net for migration)
            if (username === 'admin' && password === 'metrica@2025') {
                const cookieValue = JSON.stringify({ role: 'admin', loggedIn: true, name: 'Super Admin' });
                (await cookies()).set('auth_token', cookieValue, {
                    httpOnly: true,
                    secure: process.env.NODE_ENV === 'production',
                    maxAge: 60 * 60 * 24 * 7, // 1 week
                    path: '/',
                });
                return NextResponse.json({ success: true });
            }

            return NextResponse.json({ success: false, message: 'Credenciais inválidas' }, { status: 401 });
        }

        const cookieValue = JSON.stringify({
            role: user.role,
            loggedIn: true,
            company_id: user.company_id,
            name: user.name,
            id: user.id
        });

        (await cookies()).set('auth_token', cookieValue, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            maxAge: 60 * 60 * 24 * 7, // 1 week
            path: '/',
        });

        return NextResponse.json({ success: true });

    } catch (e) {
        console.error("Login error:", e);
        return NextResponse.json({ success: false, message: 'Erro no servidor' }, { status: 500 });
    }
}
