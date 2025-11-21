import axios from 'axios';

const META_ACCESS_TOKEN = process.env.NEXT_PUBLIC_META_ACCESS_TOKEN;
const META_AD_ACCOUNT_ID = process.env.NEXT_PUBLIC_META_AD_ACCOUNT_ID;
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

export const getAccountInsights = async (filter: DateFilter = { preset: 'maximum' }) => {
    if (!META_ACCESS_TOKEN || !META_AD_ACCOUNT_ID) {
        throw new Error('Missing Meta Ads credentials');
    }

    const params: any = {
        access_token: META_ACCESS_TOKEN,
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
        const response = await axios.get(`${BASE_URL}/act_${META_AD_ACCOUNT_ID}/insights`, { params });
        return response.data.data[0] as MetaAdsInsight;
    } catch (error) {
        console.error('Error fetching Meta Ads insights:', error);
        throw error;
    }
};

export const getAdCreativesInsights = async (filter: DateFilter = { preset: 'maximum' }) => {
    if (!META_ACCESS_TOKEN || !META_AD_ACCOUNT_ID) {
        throw new Error('Missing Meta Ads credentials');
    }

    const insightsParams = filter.preset
        ? `date_preset(${filter.preset})`
        : `time_range({"since":"${filter.since}","until":"${filter.until}"})`;

    try {
        const response = await axios.get(`${BASE_URL}/act_${META_AD_ACCOUNT_ID}/ads`, {
            params: {
                access_token: META_ACCESS_TOKEN,
                fields: `name,creative{thumbnail_url,image_url},insights.${insightsParams}{spend,cpm,cpc,ctr,actions,action_values,purchase_roas,cost_per_action_type}`,
                limit: 50
            },
        });

        return response.data.data;
    } catch (error) {
        console.error('Error fetching ad creatives:', error);
        throw error;
    }
};
