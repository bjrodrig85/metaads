'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { Calendar } from 'lucide-react';

export default function DateRangePicker() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const currentPreset = searchParams.get('preset') || 'maximum';

    const handlePresetChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const preset = e.target.value;
        const params = new URLSearchParams(searchParams);

        if (preset === 'custom') {
            // Future implementation for custom date picker
            return;
        }

        params.set('preset', preset);
        params.delete('since');
        params.delete('until');

        router.push(`/?${params.toString()}`);
    };

    return (
        <div className="flex items-center gap-2 bg-white px-4 py-2 rounded-full shadow-sm border text-sm text-gray-500">
            <Calendar className="w-4 h-4" />
            <select
                value={currentPreset}
                onChange={handlePresetChange}
                className="bg-transparent border-none outline-none cursor-pointer font-medium text-gray-700"
            >
                <option value="today">Hoje</option>
                <option value="yesterday">Ontem</option>
                <option value="last_7d">Últimos 7 dias</option>
                <option value="last_14d">Últimos 14 dias</option>
                <option value="last_30d">Últimos 30 dias</option>
                <option value="this_month">Este Mês</option>
                <option value="last_month">Mês Passado</option>
                <option value="maximum">Todo o Período</option>
            </select>
        </div>
    );
}
