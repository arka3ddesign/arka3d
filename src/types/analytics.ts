export type DeviceType = 'mobile' | 'tablet' | 'desktop';

export type AnalyticsEventName = 'contact_submit' | 'whatsapp_click' | 'portfolio_open';

export type AnalyticsRangeDays = 1 | 7 | 30;

export interface AnalyticsSummary {
  total_visitors: number;
  unique_visitors: number;
  page_views: number;
  sessions: number;
}

export interface AnalyticsDailyPoint {
  date: string;
  label: string;
  visitors: number;
  page_views: number;
  sessions: number;
}

export interface AnalyticsTopPage {
  path: string;
  views: number;
  unique_visitors: number;
}

export interface AnalyticsReferrerRow {
  source: string;
  views: number;
  visitors: number;
}

export interface AnalyticsDeviceRow {
  device: DeviceType;
  views: number;
  visitors: number;
}

export interface AnalyticsTopProject {
  project_title: string;
  opens: number;
}

export interface AnalyticsEventsSummary {
  contact_submits: number;
  whatsapp_clicks: number;
  portfolio_opens: number;
  top_projects: AnalyticsTopProject[];
}

export interface AnalyticsDashboardData {
  summary: AnalyticsSummary;
  daily: AnalyticsDailyPoint[];
  top_pages: AnalyticsTopPage[];
  referrers: AnalyticsReferrerRow[];
  devices: AnalyticsDeviceRow[];
  events: AnalyticsEventsSummary;
}
