import Sidebar from '@/components/Sidebar';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

export default async function AdminLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const cookieStore = await cookies();
    const token = cookieStore.get('auth_token')?.value;
    let isAdmin = false;

    if (token) {
        try {
            const session = JSON.parse(token);
            isAdmin = session.role === 'admin';
        } catch (e) {
            // Invalid token
        }
    }

    if (!isAdmin) {
        redirect('/');
    }

    return (
        <div className="flex min-h-screen bg-gray-100">
            <Sidebar isAdmin={true} />
            <main className="flex-1 overflow-y-auto">
                {children}
            </main>
        </div>
    );
}
