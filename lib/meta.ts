import axios from 'axios';

const DEFAULT_ACCESS_TOKEN = process.env.NEXT_PUBLIC_META_ACCESS_TOKEN;
const DEFAULT_AD_ACCOUNT_ID = process.env.NEXT_PUBLIC_META_AD_ACCOUNT_ID;
const API_VERSION = 'v18.0';
const BASE_URL = `https://graph.facebook.com/${API_VERSION}`;

export interface MetaAdsInsight {
    spend: string;
    impressions: string;
    clicks: string;
    cpc: string;
    ctr: string;
    cpp: string;
    reach: string;
    frequency: string;
    cpm: string;
    purchase_roas?: { action_type: string; value: string }[];
    actions?: { action_type: string; value: string }[];
    action_values?: { action_type: string; value: string }[];
    cost_per_action_type?: { action_type: string; value: string }[];
    date_start: string;
    date_stop: string;
}

export type DateFilter = {
    preset?: string;
    since?: string;
    until?: string;
};

export const getAccountInsights = async (filter: DateFilter = { preset: 'maximum' }, accessToken?: string, adAccountId?: string) => {
    const token = accessToken || DEFAULT_ACCESS_TOKEN;
    const accountId = adAccountId || DEFAULT_AD_ACCOUNT_ID;

    if (!token || !accountId) {
        throw new Error('Missing Meta Ads credentials');
    }

    const params: any = {
        access_token: token,
        level: 'account',
        fields: 'spend,impressions,clicks,cpc,ctr,cpp,reach,frequency,cpm,purchase_roas,actions,action_values,cost_per_action_type,date_start,date_stop',
    };

    if (filter.preset) {
        params.date_preset = filter.preset;
    } else if (filter.since && filter.until) {
        params.time_range = JSON.stringify({ since: filter.since, until: filter.until });
    } else {
        params.date_preset = 'maximum';
    }

    try {
        const response = await axios.get(`${BASE_URL}/act_${accountId}/insights`, { params });
        return response.data.data[0] as MetaAdsInsight;
    } catch (error) {
        console.error('Error fetching Meta Ads insights:', error);
        throw error;
    }
};

export const getAdCreativesInsights = async (filter: DateFilter = { preset: 'maximum' }, accessToken?: string, adAccountId?: string) => {
    const token = accessToken || DEFAULT_ACCESS_TOKEN;
    const accountId = adAccountId || DEFAULT_AD_ACCOUNT_ID;

    if (!token || !accountId) {
        throw new Error('Missing Meta Ads credentials');
    }

    const insightsParams = filter.preset
        ? `date_preset(${filter.preset})`
        : `time_range({"since":"${filter.since}","until":"${filter.until}"})`;

    try {
        const response = await axios.get(`${BASE_URL}/act_${accountId}/ads`, {
            params: {
                access_token: token,
                fields: `name,status,campaign{name,objective},adset{name,targeting},creative{thumbnail_url,image_url},insights.${insightsParams}{spend,cpm,cpc,ctr,actions,action_values,purchase_roas,cost_per_action_type}`,
                limit: 200
            },
        });

        return response.data.data || [];
    } catch (error) {
        console.error('Error fetching ad creatives:', error);
        throw error;
    }
};

export const getCampaignsInsights = async (filter: DateFilter = { preset: 'maximum' }, accessToken?: string, adAccountId?: string) => {
    const token = accessToken || DEFAULT_ACCESS_TOKEN;
    const accountId = adAccountId || DEFAULT_AD_ACCOUNT_ID;

    if (!token || !accountId) {
        throw new Error('Missing Meta Ads credentials');
    }

    const insightsParams = filter.preset
        ? `date_preset(${filter.preset})`
        : `time_range({"since":"${filter.since}","until":"${filter.until}"})`;

    try {
        const response = await axios.get(`${BASE_URL}/act_${accountId}/campaigns`, {
            params: {
                access_token: token,
                fields: `name,objective,status,insights.${insightsParams}{spend,impressions,clicks,cpc,ctr,cpm,actions,action_values,purchase_roas}`,
                limit: 500,
                filtering: JSON.stringify([
                    {
                        field: 'effective_status',
                        operator: 'IN',
                        value: ['ACTIVE', 'PAUSED', 'DELETED', 'ARCHIVED', 'IN_PROCESS', 'WITH_ISSUES']
                    }
                ])
            },
        });

        return response.data.data;
    } catch (error) {
        console.error('Error fetching campaigns:', error);
        throw error;
    }
};

export const getCampaignsDailyInsights = async (filter: DateFilter = { preset: 'maximum' }, accessToken?: string, adAccountId?: string) => {
    const token = accessToken || DEFAULT_ACCESS_TOKEN;
    const accountId = adAccountId || DEFAULT_AD_ACCOUNT_ID;

    if (!token || !accountId) {
        throw new Error('Missing Meta Ads credentials');
    }

    const insightsParams = filter.preset
        ? `date_preset(${filter.preset})`
        : `time_range({"since":"${filter.since}","until":"${filter.until}"})`;

    try {
        const response = await axios.get(`${BASE_URL}/act_${accountId}/campaigns`, {
            params: {
                access_token: token,
                fields: `name,objective,insights.${insightsParams}.time_increment(1){spend,impressions,clicks,cpc,ctr,cpm,actions,action_values,purchase_roas,date_start,date_stop}`,
                limit: 500,
                filtering: JSON.stringify([
                    {
                        field: 'effective_status',
                        operator: 'IN',
                        value: ['ACTIVE', 'PAUSED', 'DELETED', 'ARCHIVED', 'IN_PROCESS', 'WITH_ISSUES']
                    }
                ])
            },
        });

        return response.data.data;
    } catch (error) {
        console.error('Error fetching daily campaigns:', error);
        throw error;
    }
};

export const getBreakdownInsights = async (filter: DateFilter = { preset: 'maximum' }, accessToken?: string, adAccountId?: string) => {
    const token = accessToken || DEFAULT_ACCESS_TOKEN;
    const accountId = adAccountId || DEFAULT_AD_ACCOUNT_ID;

    if (!token || !accountId) {
        throw new Error('Missing Meta Ads credentials');
    }

    const params: any = {
        access_token: token,
        level: 'account',
        fields: 'spend,impressions,clicks,cpc,ctr,cpm,actions,action_values,purchase_roas',
    };

    if (filter.preset) {
        params.date_preset = filter.preset;
    } else if (filter.since && filter.until) {
        params.time_range = JSON.stringify({ since: filter.since, until: filter.until });
    } else {
        params.date_preset = 'maximum';
    }

    try {
        const [platformRes, demographicRes] = await Promise.all([
            axios.get(`${BASE_URL}/act_${accountId}/insights`, {
                params: { ...params, breakdowns: 'publisher_platform,platform_position' }
            }),
            axios.get(`${BASE_URL}/act_${accountId}/insights`, {
                params: { ...params, breakdowns: 'age,gender' }
            })
        ]);

        return {
            platforms: platformRes.data.data,
            demographics: demographicRes.data.data
        };
    } catch (error) {
        console.error('Error fetching breakdown insights:', error);
        throw error;
    }
};

export const updateAdStatus = async (adId: string, status: 'PAUSED' | 'ACTIVE', accessToken?: string) => {
    const token = accessToken || DEFAULT_ACCESS_TOKEN;

    if (!token) {
        throw new Error('Missing Meta Ads credentials');
    }

    try {
        const response = await axios.post(`${BASE_URL}/${adId}`, {
            status: status,
            access_token: token,
        });
        return response.data;
    } catch (error) {
        console.error(`Error updating ad status for ${adId}:`, error);
        throw error;
    }
};
