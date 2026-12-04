import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  AlertCircle,
  BarChart3,
  Eye,
  MessageCircle,
  Monitor,
  MousePointerClick,
  RefreshCw,
  Send,
  Smartphone,
  Tablet,
  UserCheck,
  Users,
} from 'lucide-react';
import {
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { fetchAnalyticsDashboard, fetchLiveVisitorsCount } from '../../services/analyticsApi';
import type { AnalyticsDashboardData, AnalyticsRangeDays, DeviceType } from '../../types/analytics';

const RANGE_OPTIONS: Array<{ days: AnalyticsRangeDays; label: string }> = [
  { days: 1, label: 'Today' },
  { days: 7, label: 'Last 7 days' },
  { days: 30, label: 'Last 30 days' },
];

const DEVICE_COLORS: Record<DeviceType, string> = {
  desktop: '#1F1F1F',
  mobile: '#B08D57',
  tablet: '#8A9A86',
};

const DEVICE_LABELS: Record<DeviceType, string> = {
  desktop: 'Desktop',
  mobile: 'Mobile',
  tablet: 'Tablet',
};

function DeviceIcon({ device }: { device: DeviceType }) {
  if (device === 'mobile') return <Smartphone className="h-4 w-4 text-[#8D6D3B]" aria-hidden="true" />;
  if (device === 'tablet') return <Tablet className="h-4 w-4 text-[#4A5A46]" aria-hidden="true" />;
  return <Monitor className="h-4 w-4 text-[#1F1F1F]" aria-hidden="true" />;
}

export function AnalyticsDashboard() {
  const [rangeDays, setRangeDays] = useState<AnalyticsRangeDays>(7);
  const [data, setData] = useState<AnalyticsDashboardData | null>(null);
  const [liveVisitors, setLiveVisitors] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadAnalytics = useCallback(async (days: AnalyticsRangeDays, isManualRefresh = false) => {
    if (isManualRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setErrorMessage(null);

    try {
      const [dashboardData, liveCount] = await Promise.all([
        fetchAnalyticsDashboard(days),
        fetchLiveVisitorsCount(),
      ]);
      setData(dashboardData);
      setLiveVisitors(liveCount);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to load analytics metrics from Supabase.',
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadAnalytics(rangeDays, false);
  }, [rangeDays, loadAnalytics]);

  // Refresh "Live now" count (unique visitors in the last 5 minutes) every 30 seconds
  useEffect(() => {
    const timer = window.setInterval(() => {
      void fetchLiveVisitorsCount()
        .then((count) => setLiveVisitors(count))
        .catch(() => {
          // Keep existing count if background poll fails
        });
    }, 30_000);

    return () => window.clearInterval(timer);
  }, []);

  const summaryCards = [
    {
      label: 'Total Visitors',
      value: data?.summary.total_visitors ?? 0,
      helper: 'Daily visitor visits',
      icon: Users,
    },
    {
      label: 'Unique Visitors',
      value: data?.summary.unique_visitors ?? 0,
      helper: 'Distinct anonymous browsers',
      icon: UserCheck,
    },
    {
      label: 'Page Views',
      value: data?.summary.page_views ?? 0,
      helper: 'Route loads recorded',
      icon: Eye,
    },
    {
      label: 'Sessions',
      value: data?.summary.sessions ?? 0,
      helper: 'Distinct browsing sessions',
      icon: Activity,
    },
  ];

  const totalReferrerViews = (data?.referrers ?? []).reduce((acc, item) => acc + item.views, 0);
  const totalDeviceViews = (data?.devices ?? []).reduce((acc, item) => acc + item.views, 0);

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="font-serif text-2xl font-medium text-[#1F1F1F]">Visitor Analytics</h2>
            <span
              aria-live="polite"
              className="inline-flex items-center gap-2 rounded-full border border-[#8A9A86]/50 bg-[#8A9A86]/15 px-3 py-1 text-xs font-semibold text-[#2F3B2D]"
            >
              <span className="relative flex h-2 w-2" aria-hidden="true">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#4A5A46] opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-[#4A5A46]" />
              </span>
              Live now: {liveVisitors} active
            </span>
          </div>
          <p className="mt-1 text-sm text-[#5C5852]">
            Cookieless, privacy-friendly insights excluding admin visits, bots, and Do Not Track.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Analytics date range"
            className="inline-flex rounded-full border border-[#D9D0C1] bg-white p-1"
          >
            {RANGE_OPTIONS.map((opt) => {
              const active = rangeDays === opt.days;
              return (
                <button
                  key={opt.days}
                  type="button"
                  onClick={() => setRangeDays(opt.days)}
                  aria-pressed={active}
                  className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-[#1F1F1F] text-[#FAF7F2]'
                      : 'text-[#4A4742] hover:text-[#1F1F1F]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            disabled={loading || refreshing}
            onClick={() => void loadAnalytics(rangeDays, true)}
            aria-label="Refresh analytics"
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-[#D9D0C1] bg-white px-3.5 text-xs font-semibold uppercase tracking-[0.12em] text-[#1F1F1F] transition-colors hover:border-[#B08D57] disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
        </div>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-950"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-800" aria-hidden="true" />
            <div className="space-y-1.5">
              <p className="font-semibold">Analytics database setup needed</p>
              <p className="text-xs leading-relaxed text-amber-900">
                Could not fetch analytics ({errorMessage}). Run{' '}
                <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono">
                  supabase-analytics.sql
                </code>{' '}
                inside your Supabase SQL Editor, then click Refresh.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Summary KPI Cards */}
      {loading && !data ? (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4" aria-label="Loading analytics summary">
          {[0, 1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="animate-pulse rounded-2xl border border-[#E4DDD0] bg-white p-5"
            >
              <div className="h-3 w-24 rounded bg-[#EAE2D3]" />
              <div className="mt-3 h-8 w-16 rounded bg-[#EAE2D3]" />
              <div className="mt-2 h-3 w-32 rounded bg-[#F2ECE1]" />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {summaryCards.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.label}
                className="rounded-2xl border border-[#E4DDD0] bg-white p-5 shadow-[0_12px_30px_-24px_rgba(31,31,31,0.18)]"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#5C5852]">
                    {card.label}
                  </p>
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#F2ECE1] text-[#8D6D3B]">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                </div>
                <p className="mt-3 font-serif text-3xl font-medium text-[#1F1F1F]">
                  {card.value.toLocaleString()}
                </p>
                <p className="mt-1 text-xs text-[#6B665E]">{card.helper}</p>
              </div>
            );
          })}
        </div>
      )}

      {/* Charts Row: Line Chart + Device Donut */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Visitors Per Day Line Chart */}
        <div className="rounded-2xl border border-[#E4DDD0] bg-white p-5 sm:p-6 lg:col-span-8">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h3 className="font-serif text-xl font-medium text-[#1F1F1F]">Visitors per Day</h3>
              <p className="text-xs text-[#5C5852]">
                Daily unique visitors and total page views across the selected window
              </p>
            </div>
            <BarChart3 className="h-5 w-5 text-[#8D6D3B]" aria-hidden="true" />
          </div>

          {loading && !data ? (
            <div className="h-[260px] animate-pulse rounded-xl bg-[#FAF7F2]" />
          ) : (data?.daily ?? []).length === 0 ? (
            <div className="flex h-[260px] flex-col items-center justify-center rounded-xl border border-dashed border-[#D9D0C1] bg-[#FAF7F2]/60 px-4 text-center">
              <p className="text-sm font-medium text-[#1F1F1F]">No daily trend data yet</p>
              <p className="mt-1 text-xs text-[#5C5852]">
                Public visits will populate this chart automatically.
              </p>
            </div>
          ) : (
            <div className="h-[260px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data?.daily ?? []} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E4DDD0" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fill: '#5C5852', fontSize: 11 }}
                    tickLine={false}
                    axisLine={{ stroke: '#E4DDD0' }}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fill: '#5C5852', fontSize: 11 }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FAF7F2',
                      borderColor: '#D9D0C1',
                      borderRadius: '12px',
                      fontSize: '12px',
                      color: '#1F1F1F',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
                  <Line
                    type="monotone"
                    dataKey="visitors"
                    name="Visitors"
                    stroke="#1F1F1F"
                    strokeWidth={2.5}
                    dot={{ r: 3, fill: '#1F1F1F' }}
                    activeDot={{ r: 5 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="page_views"
                    name="Page Views"
                    stroke="#B08D57"
                    strokeWidth={2}
                    dot={{ r: 2.5, fill: '#B08D57' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Device Split Donut Chart */}
        <div className="rounded-2xl border border-[#E4DDD0] bg-white p-5 sm:p-6 lg:col-span-4">
          <h3 className="font-serif text-xl font-medium text-[#1F1F1F]">Devices</h3>
          <p className="text-xs text-[#5C5852]">Share of views across mobile, desktop &amp; tablet</p>

          {loading && !data ? (
            <div className="mt-4 h-[240px] animate-pulse rounded-xl bg-[#FAF7F2]" />
          ) : (data?.devices ?? []).length === 0 ? (
            <div className="mt-4 flex h-[240px] flex-col items-center justify-center rounded-xl border border-dashed border-[#D9D0C1] bg-[#FAF7F2]/60 px-4 text-center">
              <p className="text-sm font-medium text-[#1F1F1F]">No device telemetry yet</p>
              <p className="mt-1 text-xs text-[#5C5852]">
                Visit the public site from desktop or phone to record device shares.
              </p>
            </div>
          ) : (
            <div className="mt-3">
              <div className="h-[180px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={data?.devices ?? []}
                      dataKey="views"
                      nameKey="device"
                      innerRadius={48}
                      outerRadius={74}
                      paddingAngle={3}
                    >
                      {(data?.devices ?? []).map((entry) => (
                        <Cell
                          key={entry.device}
                          fill={DEVICE_COLORS[entry.device] ?? '#B08D57'}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value: unknown, name: unknown) => [
                        `${String(value)} views`,
                        DEVICE_LABELS[name as DeviceType] ?? String(name),
                      ]}
                      contentStyle={{
                        backgroundColor: '#FAF7F2',
                        borderColor: '#D9D0C1',
                        borderRadius: '12px',
                        fontSize: '12px',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <ul className="mt-2 space-y-2 border-t border-[#F2ECE1] pt-3">
                {(data?.devices ?? []).map((row) => {
                  const pct =
                    totalDeviceViews > 0 ? Math.round((row.views / totalDeviceViews) * 100) : 0;
                  return (
                    <li key={row.device} className="flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-2 font-medium text-[#1F1F1F]">
                        <DeviceIcon device={row.device} />
                        {DEVICE_LABELS[row.device] ?? row.device}
                      </span>
                      <span className="text-[#5C5852]">
                        {pct}% ({row.views})
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>
      </div>

      {/* Top Pages & Traffic Sources Row */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Top Pages Table */}
        <div className="rounded-2xl border border-[#E4DDD0] bg-white p-5 sm:p-6">
          <h3 className="font-serif text-xl font-medium text-[#1F1F1F]">Top Pages</h3>
          <p className="mt-0.5 text-xs text-[#5C5852]">Most viewed public routes</p>

          {(data?.top_pages ?? []).length === 0 ? (
            <div className="mt-4 rounded-xl border border-dashed border-[#D9D0C1] bg-[#FAF7F2]/60 px-4 py-8 text-center text-xs text-[#5C5852]">
              No page views recorded yet for this range.
            </div>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E4DDD0] text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5C5852]">
                    <th className="py-2.5 pr-4">Path</th>
                    <th className="px-3 py-2.5 text-right">Views</th>
                    <th className="py-2.5 pl-3 text-right">Unique</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F2ECE1]">
                  {(data?.top_pages ?? []).map((row) => (
                    <tr key={row.path}>
                      <td className="py-2.5 pr-4 font-mono text-xs text-[#1F1F1F]">{row.path}</td>
                      <td className="px-3 py-2.5 text-right text-xs font-semibold text-[#1F1F1F]">
                        {row.views}
                      </td>
                      <td className="py-2.5 pl-3 text-right text-xs text-[#5C5852]">
                        {row.unique_visitors}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Traffic Sources */}
        <div className="rounded-2xl border border-[#E4DDD0] bg-white p-5 sm:p-6">
          <h3 className="font-serif text-xl font-medium text-[#1F1F1F]">Traffic Sources</h3>
          <p className="mt-0.5 text-xs text-[#5C5852]">Direct, Google, Instagram, WhatsApp &amp; other referrers</p>

          {(data?.referrers ?? []).length === 0 ? (
            <div className="mt-4 rounded-xl border border-dashed border-[#D9D0C1] bg-[#FAF7F2]/60 px-4 py-8 text-center text-xs text-[#5C5852]">
              No traffic sources recorded yet for this range.
            </div>
          ) : (
            <div className="mt-4 space-y-3.5">
              {(data?.referrers ?? []).map((row) => {
                const pct =
                  totalReferrerViews > 0 ? Math.round((row.views / totalReferrerViews) * 100) : 0;
                return (
                  <div key={row.source} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-[#1F1F1F]">{row.source}</span>
                      <span className="text-[#5C5852]">
                        {row.visitors} visitor{row.visitors === 1 ? '' : 's'} · {row.views} views ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-[#F2ECE1]">
                      <div
                        className="h-full rounded-full bg-[#B08D57] transition-all duration-500"
                        style={{ width: `${Math.max(pct, 3)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Events & Most Opened Portfolio Projects */}
      <div className="rounded-2xl border border-[#E4DDD0] bg-white p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <h3 className="font-serif text-xl font-medium text-[#1F1F1F]">Studio Events</h3>
            <p className="mt-0.5 text-xs text-[#5C5852]">
              Key conversion actions and most inspected portfolio renders
            </p>
          </div>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-[#E4DDD0] bg-[#FAF7F2]/70 p-4">
            <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-[0.14em] text-[#5C5852]">
              <span>Contact Submits</span>
              <Send className="h-4 w-4 text-[#8D6D3B]" aria-hidden="true" />
            </div>
            <p className="mt-2 font-serif text-2xl font-medium text-[#1F1F1F]">
              {data?.events.contact_submits ?? 0}
            </p>
          </div>

          <div className="rounded-xl border border-[#E4DDD0] bg-[#FAF7F2]/70 p-4">
            <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-[0.14em] text-[#5C5852]">
              <span>WhatsApp Clicks</span>
              <MessageCircle className="h-4 w-4 text-[#4A5A46]" aria-hidden="true" />
            </div>
            <p className="mt-2 font-serif text-2xl font-medium text-[#1F1F1F]">
              {data?.events.whatsapp_clicks ?? 0}
            </p>
          </div>

          <div className="rounded-xl border border-[#E4DDD0] bg-[#FAF7F2]/70 p-4">
            <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-[0.14em] text-[#5C5852]">
              <span>Portfolio Opens</span>
              <MousePointerClick className="h-4 w-4 text-[#1F1F1F]" aria-hidden="true" />
            </div>
            <p className="mt-2 font-serif text-2xl font-medium text-[#1F1F1F]">
              {data?.events.portfolio_opens ?? 0}
            </p>
          </div>
        </div>

        <div className="mt-6 border-t border-[#F2ECE1] pt-5">
          <h4 className="text-xs font-semibold uppercase tracking-[0.16em] text-[#5C5852]">
            Most Opened Portfolio Projects
          </h4>
          {(data?.events.top_projects ?? []).length === 0 ? (
            <p className="mt-3 text-xs text-[#6B665E]">
              No portfolio lightbox opens recorded yet for this range.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-[#F2ECE1]">
              {(data?.events.top_projects ?? []).map((proj) => (
                <li
                  key={proj.project_title}
                  className="flex items-center justify-between gap-4 py-2.5 text-sm"
                >
                  <span className="truncate font-medium text-[#1F1F1F]">{proj.project_title}</span>
                  <span className="shrink-0 rounded-full bg-[#F2ECE1] px-3 py-0.5 text-xs font-semibold text-[#8D6D3B]">
                    {proj.opens} open{proj.opens === 1 ? '' : 's'}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
