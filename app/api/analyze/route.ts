import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { getAdCreativesInsights, getBreakdownInsights, getCampaignsInsights, getCampaignsDailyInsights } from '@/lib/meta';
import { analyzeCampaigns } from '@/lib/openai';
import { analyzeCampaignsGemini } from '@/lib/gemini';

export const runtime = 'nodejs';

export async function POST(request: Request) {
    try {
        const { campaignIds, provider = 'openai' } = await request.json();

        if (!campaignIds || !Array.isArray(campaignIds)) {
            return NextResponse.json({ error: 'Invalid campaign IDs' }, { status: 400 });
        }

        const cookieStore = await cookies();
        const authCookie = cookieStore.get('auth_token');

        let accessToken: string | undefined;
        let adAccountId: string | undefined;

        if (authCookie) {
            try {
                const session = JSON.parse(authCookie.value);
                if (session.company_id) {
                    const { supabase } = await import('@/lib/supabase');
                    const { data: company } = await supabase
                        .from('companies')
                        .select('meta_access_token, meta_ad_account_id')
                        .eq('id', session.company_id)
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

        // Fetch all ads data, campaigns (for totals), daily trends, and breakdowns in parallel
        const [allAds, allCampaigns, dailyCampaigns, breakdownData] = await Promise.all([
            getAdCreativesInsights(undefined, accessToken, adAccountId),
            getCampaignsInsights(undefined, accessToken, adAccountId), // Uses default filtering (ACTIVE, PAUSED, DELETED, ARCHIVED)
            getCampaignsDailyInsights(undefined, accessToken, adAccountId),
            getBreakdownInsights(undefined, accessToken, adAccountId)
        ]);

        // Filter ads for selected campaigns
        const selectedAds = allAds.filter((ad: any) => campaignIds.includes(ad.campaign?.id));

        // Filter campaigns for selected IDs
        const selectedCampaigns = allCampaigns.filter((camp: any) => campaignIds.includes(camp.id));
        const selectedDailyCampaigns = dailyCampaigns.filter((camp: any) => campaignIds.includes(camp.id));

        // Prepare Daily Data (Trends)
        const dailyData = selectedDailyCampaigns.map((camp: any) => {
            const dailyInsights = camp.insights?.data || [];
            return {
                name: camp.name,
                objective: camp.objective,
                daily_breakdown: dailyInsights.map((day: any) => ({
                    date: day.date_start,
                    spend: day.spend,
                    roas: day.purchase_roas?.[0]?.value || 0,
                    purchases: day.actions?.find((a: any) => a.action_type === 'purchase')?.value || 0,
                    leads: day.actions?.find((a: any) => a.action_type === 'lead' || a.action_type === 'on_facebook_lead')?.value || 0,
                    cpl: day.cost_per_action_type?.find((a: any) => a.action_type === 'lead' || a.action_type === 'on_facebook_lead')?.value || 0,
                    cpp: day.cost_per_action_type?.find((a: any) => a.action_type === 'purchase')?.value || 0,
                }))
            };
        });

        // Prepare Campaign Data (High Level Totals)
        const campaignsData = selectedCampaigns.map((camp: any) => {
            const insights = camp.insights?.data?.[0] || {};
            const getActionValue = (actionType: string) => insights.actions?.find((a: any) => a.action_type === actionType)?.value;
            const getActionValueAmount = (actionType: string) => insights.action_values?.find((a: any) => a.action_type === actionType)?.value;

            return {
                name: camp.name,
                objective: camp.objective,
                status: camp.status,
                spend: insights.spend,
                impressions: insights.impressions,
                clicks: insights.clicks,
                roas: insights.purchase_roas?.[0]?.value,
                purchases: getActionValue('purchase'),
                conversion_value: getActionValueAmount('purchase') || getActionValueAmount('omni_purchase'),
                leads: getActionValue('lead') || getActionValue('on_facebook_lead'),
                cost_per_purchase: insights.cost_per_action_type?.find((a: any) => a.action_type === 'purchase')?.value,
                cost_per_lead: insights.cost_per_action_type?.find((a: any) => a.action_type === 'lead' || a.action_type === 'on_facebook_lead')?.value,
            };
        });

        // Prepare Ad Data (Creative Level)
        const analysisData = selectedAds.map((ad: any) => {
            const insights = ad.insights?.data?.[0] || {};
            const getActionValue = (actionType: string) => insights.actions?.find((a: any) => a.action_type === actionType)?.value;

            return {
                id: ad.id,
                campaign: ad.campaign?.name,
                adset: ad.adset?.name,
                targeting: ad.adset?.targeting,
                ad_name: ad.name,
                spend: insights.spend,
                cpm: insights.cpm,
                ctr: insights.ctr,
                cpc: insights.cpc,
                roas: insights.purchase_roas?.[0]?.value,
                purchases: getActionValue('purchase'),
                cost_per_purchase: insights.cost_per_action_type?.find((a: any) => a.action_type === 'purchase')?.value,
                quality_ranking: insights.quality_ranking,
                engagement_rate_ranking: insights.engagement_rate_ranking,
                conversion_rate_ranking: insights.conversion_rate_ranking,
                video_3s_views: getActionValue('video_3_sec_watched_actions'),
                video_100_views: getActionValue('video_p100_watched_actions'),
                video_avg_time: getActionValue('video_avg_time_watched_actions')
            };
        });

        // Call AI Provider
        let result;
        if (provider === 'gemini') {
            result = await analyzeCampaignsGemini(analysisData, breakdownData, campaignsData, dailyData);
        } else {
            result = await analyzeCampaigns(analysisData, breakdownData, campaignsData, dailyData);
        }

        // Save to Supabase (Fire and Forget)
        try {
            const { supabase } = await import('@/lib/supabase');
            await supabase.from('analyses').insert({
                provider,
                model: result.model,
                campaign_ids: campaignIds,
                analysis_data: result.analysis
            });
        } catch (dbError) {
            console.error('Failed to save analysis to Supabase:', dbError);
            // Don't fail the request if saving fails
        }

        return NextResponse.json(result);
    } catch (error) {
        console.error(error);
        return NextResponse.json({ error: 'Failed to analyze' }, { status: 500 });
    }
}
