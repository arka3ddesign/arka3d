import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AdminDashboardPage } from '../src/admin/pages/AdminDashboardPage';
import { Footer } from '../src/components/Footer';
import {
  detectBrowserName,
  detectDeviceType,
  isBotUserAgent,
  normalizeReferrer,
  resetAnalyticsDeduplicationForTest,
  trackPageView,
  trackSiteEvent,
} from '../src/lib/analytics';

vi.mock('recharts', async () => {
  const actual = await vi.importActual<typeof import('recharts')>('recharts');
  return {
    ...actual,
    ResponsiveContainer: ({ children }: { children: React.ReactNode }) => (
      <div style={{ width: 640, height: 260 }}>{children}</div>
    ),
  };
});

interface PageViewInsertRow {
  path: string;
  visitor_id: string;
  session_id: string;
  referrer: string;
  device_type: 'mobile' | 'tablet' | 'desktop';
  browser: string;
  country: string | null;
}

interface SiteEventInsertRow {
  event_name: 'contact_submit' | 'whatsapp_click' | 'portfolio_open';
  path: string;
  label: string;
  visitor_id: string;
}

let pageViewsTable: PageViewInsertRow[] = [];
let siteEventsTable: SiteEventInsertRow[] = [];
let mockSession: { user: { id: string; email: string } } | null = null;
let shouldInsertThrow = false;

vi.mock('../src/lib/supabase', () => ({
  SUPABASE_STORAGE_BUCKET: 'site-media',
  isSupabaseConfigured: true,
  requireSupabase: () => ({
    rpc: async (fnName: string, params?: { p_days?: number }) => {
      if (fnName === 'get_analytics_live_visitors') {
        const distinctVisitors = new Set(pageViewsTable.map((r) => r.visitor_id)).size;
        return { data: distinctVisitors, error: null };
      }
      if (fnName === 'get_analytics_dashboard') {
        const days = params?.p_days ?? 7;
        const distinctVisitors = new Set(pageViewsTable.map((r) => r.visitor_id)).size;
        const distinctSessions = new Set(pageViewsTable.map((r) => r.session_id)).size;

        const pathMap = new Map<string, { views: number; visitors: Set<string> }>();
        pageViewsTable.forEach((pv) => {
          const entry = pathMap.get(pv.path) ?? { views: 0, visitors: new Set<string>() };
          entry.views += 1;
          entry.visitors.add(pv.visitor_id);
          pathMap.set(pv.path, entry);
        });

        const refMap = new Map<string, { views: number; visitors: Set<string> }>();
        pageViewsTable.forEach((pv) => {
          const entry = refMap.get(pv.referrer) ?? { views: 0, visitors: new Set<string>() };
          entry.views += 1;
          entry.visitors.add(pv.visitor_id);
          refMap.set(pv.referrer, entry);
        });

        const deviceMap = new Map<'mobile' | 'tablet' | 'desktop', { views: number; visitors: Set<string> }>();
        pageViewsTable.forEach((pv) => {
          const entry = deviceMap.get(pv.device_type) ?? { views: 0, visitors: new Set<string>() };
          entry.views += 1;
          entry.visitors.add(pv.visitor_id);
          deviceMap.set(pv.device_type, entry);
        });

        const topProjectsMap = new Map<string, number>();
        siteEventsTable
          .filter((ev) => ev.event_name === 'portfolio_open')
          .forEach((ev) => {
            const key = ev.label || ev.path;
            topProjectsMap.set(key, (topProjectsMap.get(key) ?? 0) + 1);
          });

        return {
          data: {
            summary: {
              total_visitors: distinctVisitors,
              unique_visitors: distinctVisitors,
              page_views: pageViewsTable.length,
              sessions: distinctSessions,
            },
            daily: [
              {
                date: '2026-12-04',
                label: `Dec 04 (${days}d)`,
                visitors: distinctVisitors,
                page_views: pageViewsTable.length,
                sessions: distinctSessions,
              },
            ],
            top_pages: Array.from(pathMap.entries()).map(([path, v]) => ({
              path,
              views: v.views,
              unique_visitors: v.visitors.size,
            })),
            referrers: Array.from(refMap.entries()).map(([source, v]) => ({
              source,
              views: v.views,
              visitors: v.visitors.size,
            })),
            devices: Array.from(deviceMap.entries()).map(([device, v]) => ({
              device,
              views: v.views,
              visitors: v.visitors.size,
            })),
            events: {
              contact_submits: siteEventsTable.filter((e) => e.event_name === 'contact_submit').length,
              whatsapp_clicks: siteEventsTable.filter((e) => e.event_name === 'whatsapp_click').length,
              portfolio_opens: siteEventsTable.filter((e) => e.event_name === 'portfolio_open').length,
              top_projects: Array.from(topProjectsMap.entries()).map(([project_title, opens]) => ({
                project_title,
                opens,
              })),
            },
          },
          error: null,
        };
      }
      return { data: null, error: null };
    },
  }),
  supabase: {
    auth: {
      getSession: async () => ({ data: { session: mockSession } }),
    },
    from: (table: string) => ({
      insert: async (payload: PageViewInsertRow | SiteEventInsertRow) => {
        if (shouldInsertThrow) {
          throw new Error('Simulated Supabase outage');
        }
        if (table === 'page_views') {
          pageViewsTable.push(payload as PageViewInsertRow);
        } else if (table === 'site_events') {
          siteEventsTable.push(payload as SiteEventInsertRow);
        }
        return { error: null };
      },
    }),
  },
}));

vi.mock('../src/admin/context/AuthContext', () => ({
  AuthProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  useAuth: () => ({
    session: { user: { id: 'admin-1', email: 'arka3ddesigns@gmail.com' } },
    user: { id: 'admin-1', email: 'arka3ddesigns@gmail.com' },
    loading: false,
    isConfigured: true,
    passwordRecovery: false,
    signIn: vi.fn(),
    signOut: vi.fn(),
    requestPasswordReset: vi.fn(),
    updatePassword: vi.fn(),
    clearPasswordRecovery: vi.fn(),
  }),
}));

describe('Privacy-Friendly Visitor Analytics & Admin Dashboard', () => {
  beforeEach(() => {
    pageViewsTable = [];
    siteEventsTable = [];
    mockSession = null;
    shouldInsertThrow = false;
    window.localStorage.clear();
    window.sessionStorage.clear();
    resetAnalyticsDeduplicationForTest();
    Object.defineProperty(navigator, 'doNotTrack', { configurable: true, value: '0' });
    Object.defineProperty(navigator, 'userAgent', {
      configurable: true,
      value: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/126.0.0.0 Safari/537.36',
    });
    Object.defineProperty(document, 'referrer', {
      configurable: true,
      value: 'https://l.instagram.com/',
    });
  });

  it('tracks an anonymous visit + events and displays them in the /admin Analytics tab', async () => {
    const user = userEvent.setup();

    await trackPageView('/');
    await trackSiteEvent('contact_submit', 'Residential Interior', '/');
    await trackSiteEvent('whatsapp_click', 'WhatsApp Studio Button', '/');
    await trackSiteEvent('portfolio_open', 'Open Living & Hallway', '/');

    expect(pageViewsTable).toHaveLength(1);
    expect(pageViewsTable[0]).toMatchObject({
      path: '/',
      referrer: 'Instagram',
      browser: 'Chrome',
    });
    expect(pageViewsTable[0].visitor_id.length).toBeGreaterThanOrEqual(8);
    expect(pageViewsTable[0].session_id.length).toBeGreaterThanOrEqual(8);
    expect(siteEventsTable).toHaveLength(3);

    render(
      <MemoryRouter initialEntries={['/admin']}>
        <AdminDashboardPage />
      </MemoryRouter>,
    );

    await user.click(screen.getByRole('tab', { name: /Analytics/i }));

    expect(await screen.findByText(/Live now: 1 active/i)).toBeInTheDocument();
    expect(await screen.findByText('Instagram')).toBeInTheDocument();
    expect(screen.getByText('Open Living & Hallway')).toBeInTheDocument();
    expect(screen.getByText('Contact Submits')).toBeInTheDocument();
    expect(screen.getByText('WhatsApp Clicks')).toBeInTheDocument();

    // Switch date range filter
    await user.click(screen.getByRole('button', { name: 'Last 30 days' }));
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Last 30 days' })).toHaveAttribute(
        'aria-pressed',
        'true',
      );
    });
  });

  it('respects /admin exclusion, logged-in admin, Do Not Track, crawlers, and non-blocking failures', async () => {
    await trackPageView('/admin');
    expect(pageViewsTable).toHaveLength(0);

    mockSession = { user: { id: 'admin-1', email: 'arka3ddesigns@gmail.com' } };
    await trackPageView('/');
    expect(pageViewsTable).toHaveLength(0);
    mockSession = null;

    Object.defineProperty(navigator, 'doNotTrack', { configurable: true, value: '1' });
    await trackPageView('/');
    expect(pageViewsTable).toHaveLength(0);
    Object.defineProperty(navigator, 'doNotTrack', { configurable: true, value: '0' });

    Object.defineProperty(navigator, 'userAgent', {
      configurable: true,
      value: 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
    });
    await trackPageView('/');
    expect(pageViewsTable).toHaveLength(0);

    // Failures must be completely non-blocking and never throw
    Object.defineProperty(navigator, 'userAgent', {
      configurable: true,
      value: 'Mozilla/5.0 Chrome/126.0',
    });
    shouldInsertThrow = true;
    await expect(trackPageView('/')).resolves.toBeUndefined();
    await expect(trackSiteEvent('contact_submit', 'Test')).resolves.toBeUndefined();
  });

  it('correctly classifies devices, browsers, bots, and traffic referrers', () => {
    expect(detectDeviceType('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0)', 390)).toBe('mobile');
    expect(detectDeviceType('Mozilla/5.0 (iPad; CPU OS 17_0)', 820)).toBe('tablet');
    expect(detectDeviceType('Mozilla/5.0 (Windows NT 10.0; Win64; x64)', 1280)).toBe('desktop');
    expect(detectBrowserName('Mozilla/5.0 Edg/126.0')).toBe('Edge');
    expect(detectBrowserName('Mozilla/5.0 Firefox/128.0')).toBe('Firefox');
    expect(isBotUserAgent('Googlebot/2.1')).toBe(true);
    expect(normalizeReferrer('https://www.google.com/search?q=arka', 'localhost')).toBe('Google');
    expect(normalizeReferrer('', 'localhost', '?utm_source=whatsapp')).toBe('WhatsApp');
    expect(normalizeReferrer('', 'localhost', '')).toBe('Direct');
  });

  it('displays anonymous cookieless analytics notice in the Footer', () => {
    render(<Footer />);
    expect(screen.getByText(/anonymous, cookieless analytics/i)).toBeInTheDocument();
  });
});
