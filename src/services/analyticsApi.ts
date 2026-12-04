import { requireSupabase } from '../lib/supabase';
import type { AnalyticsDashboardData, AnalyticsRangeDays } from '../types/analytics';

export async function fetchAnalyticsDashboard(
  days: AnalyticsRangeDays,
): Promise<AnalyticsDashboardData> {
  const client = requireSupabase();
  const { data, error } = await client.rpc('get_analytics_dashboard', {
    p_days: days,
  });

  if (error) {
    throw new Error(error.message);
  }

  const parsed = (data ?? {}) as Partial<AnalyticsDashboardData>;
  return {
    summary: parsed.summary ?? {
      total_visitors: 0,
      unique_visitors: 0,
      page_views: 0,
      sessions: 0,
    },
    daily: Array.isArray(parsed.daily) ? parsed.daily : [],
    top_pages: Array.isArray(parsed.top_pages) ? parsed.top_pages : [],
    referrers: Array.isArray(parsed.referrers) ? parsed.referrers : [],
    devices: Array.isArray(parsed.devices) ? parsed.devices : [],
    events: parsed.events ?? {
      contact_submits: 0,
      whatsapp_clicks: 0,
      portfolio_opens: 0,
      top_projects: [],
    },
  };
}

export async function fetchLiveVisitorsCount(): Promise<number> {
  const client = requireSupabase();
  const { data, error } = await client.rpc('get_analytics_live_visitors');

  if (error) {
    throw new Error(error.message);
  }

  return typeof data === 'number' ? data : Number(data ?? 0);
}
