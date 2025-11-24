import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { getAdCreativesInsights } from '@/lib/meta';

export const runtime = 'nodejs';

export async function GET(request: Request) {
    try {
        const { searchParams } = new URL(request.url);
        const companyIdParam = searchParams.get('companyId');

        const cookieStore = await cookies();
        const authCookie = cookieStore.get('auth_token');

        let accessToken: string | undefined;
        let adAccountId: string | undefined;

        if (authCookie) {
            try {
                const session = JSON.parse(authCookie.value);

                // Determine which company ID to use
                // If admin and param provided, use param. Otherwise use session company_id.
                let targetCompanyId = session.company_id;
                if (session.role === 'admin' && companyIdParam) {
                    targetCompanyId = companyIdParam;
                }

                if (targetCompanyId) {
                    const { supabase } = await import('@/lib/supabase');
                    const { data: company } = await supabase
                        .from('companies')
                        .select('meta_access_token, meta_ad_account_id')
                        .eq('id', targetCompanyId)
                        .single();

                    if (company) {
                        accessToken = company.meta_access_token;
                        adAccountId = company.meta_ad_account_id;
                    }
                }
            } catch (e) {
                console.error("Error parsing session:", e);
            }
        }

        const ads = await getAdCreativesInsights(undefined, accessToken, adAccountId);

        // Group by campaign to get unique campaigns
        const campaignsMap = new Map();
        ads.forEach((ad: any) => {
            if (ad.campaign && !campaignsMap.has(ad.campaign.id)) {
                campaignsMap.set(ad.campaign.id, {
                    id: ad.campaign.id,
                    name: ad.campaign.name
                });
            }
        });

        return NextResponse.json(Array.from(campaignsMap.values()));
    } catch (error) {
        console.error('API Error fetching campaigns:', error);
        return NextResponse.json({ error: 'Failed to fetch campaigns' }, { status: 500 });
    }
}
