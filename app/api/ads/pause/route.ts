import { NextResponse } from 'next/server';
import { updateAdStatus } from '@/lib/meta';

export async function POST(request: Request) {
    try {
        const { adId } = await request.json();

        if (!adId) {
            return NextResponse.json({ error: 'Ad ID is required' }, { status: 400 });
        }

        const result = await updateAdStatus(adId, 'PAUSED');

        return NextResponse.json({ success: true, result });
    } catch (error) {
        console.error('Failed to pause ad:', error);
        return NextResponse.json({ error: 'Failed to pause ad' }, { status: 500 });
    }
}
