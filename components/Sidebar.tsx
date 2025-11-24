'use client';

import { LayoutDashboard, Eye, LogOut, Building2, Users } from 'lucide-react';
import { logout } from '@/app/actions/auth';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

interface SidebarProps {
    isAdmin: boolean;
}

export default function Sidebar({ isAdmin }: SidebarProps) {
    const pathname = usePathname();

    const isActive = (path: string) => pathname === path;

    return (
        <aside className="w-64 bg-white shadow-xl hidden md:flex flex-col z-10 h-screen sticky top-0">
            <div className="p-6 border-b">
                <h1 className="text-2xl font-bold text-blue-600">Clínica Lucrativa</h1>
                <p className="text-xs text-gray-500 mt-1">Performance Dashboard</p>
            </div>
            <nav className="flex-1 p-4 space-y-2">
                <Link
                    href="/"
                    className={`flex items-center gap-3 px-4 py-3 rounded-lg font-medium transition-colors ${isActive('/') ? 'text-blue-600 bg-blue-50' : 'text-gray-600 hover:bg-gray-50'
                        }`}
                >
                    <LayoutDashboard className="w-5 h-5" />
                    Visão Geral
                </Link>

                {isAdmin && (
                    <>
                        <div className="pt-4 pb-2 px-4 text-xs font-semibold text-gray-400 uppercase tracking-wider">
                            Administração
                        </div>
                        <Link
                            href="/ai-analysis"
                            className={`flex items-center gap-3 px-4 py-3 rounded-lg font-medium transition-colors ${isActive('/ai-analysis') ? 'text-purple-600 bg-purple-50' : 'text-gray-600 hover:bg-gray-50'
                                }`}
                        >
                            <Eye className="w-5 h-5" />
                            Análise por IA
                        </Link>
                        <Link
                            href="/admin/companies"
                            className={`flex items-center gap-3 px-4 py-3 rounded-lg font-medium transition-colors ${isActive('/admin/companies') ? 'text-blue-600 bg-blue-50' : 'text-gray-600 hover:bg-gray-50'
                                }`}
                        >
                            <Building2 className="w-5 h-5" />
                            Empresas
                        </Link>
                        <Link
                            href="/admin/users"
                            className={`flex items-center gap-3 px-4 py-3 rounded-lg font-medium transition-colors ${isActive('/admin/users') ? 'text-blue-600 bg-blue-50' : 'text-gray-600 hover:bg-gray-50'
                                }`}
                        >
                            <Users className="w-5 h-5" />
                            Usuários
                        </Link>
                    </>
                )}
            </nav>
            <div className="p-4 border-t">
                <form action={logout}>
                    <button type="submit" className="flex items-center gap-3 px-4 py-2 text-gray-600 hover:text-red-600 transition-colors w-full">
                        <LogOut className="w-5 h-5" />
                        Sair
                    </button>
                </form>
            </div>
        </aside>
    );
}
