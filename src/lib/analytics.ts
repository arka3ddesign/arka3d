import { isSupabaseConfigured, supabase } from './supabase';
import type { AnalyticsEventName, DeviceType } from '../types/analytics';

const VISITOR_ID_KEY = 'arka_visitor_id';
const SESSION_ID_KEY = 'arka_session_id';

const BOT_USER_AGENT_REGEX =
  /bot|crawler|spider|crawling|slurp|duckduckbot|baiduspider|yandexbot|bingpreview|facebookexternalhit|headlesschrome|lighthouse|pingdom|gtmetrix|bytespider|gptbot|claudebot|googleother|semrushbot|ahrefsbot|mj12bot|dotbot|puppeteer|playwright/i;

let lastPageViewPath = '';
let lastPageViewAt = 0;

function generateUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (char) => {
    const rand = (Math.random() * 16) | 0;
    const val = char === 'x' ? rand : (rand & 0x3) | 0x8;
    return val.toString(16);
  });
}

export function getOrCreateVisitorId(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    let id = window.localStorage.getItem(VISITOR_ID_KEY);
    if (!id) {
      id = generateUuid();
      window.localStorage.setItem(VISITOR_ID_KEY, id);
    }
    return id;
  } catch {
    return null;
  }
}

export function getOrCreateSessionId(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    let id = window.sessionStorage.getItem(SESSION_ID_KEY);
    if (!id) {
      id = generateUuid();
      window.sessionStorage.setItem(SESSION_ID_KEY, id);
    }
    return id;
  } catch {
    return null;
  }
}

export function isDoNotTrackEnabled(): boolean {
  if (typeof navigator === 'undefined' && typeof window === 'undefined') return false;
  const navDnt = typeof navigator !== 'undefined' ? navigator.doNotTrack : undefined;
  const winDnt =
    typeof window !== 'undefined'
      ? (window as Window & { doNotTrack?: string }).doNotTrack
      : undefined;
  const msDnt =
    typeof navigator !== 'undefined'
      ? (navigator as Navigator & { msDoNotTrack?: string }).msDoNotTrack
      : undefined;

  const value = String(navDnt ?? winDnt ?? msDnt ?? '').toLowerCase();
  return value === '1' || value === 'yes';
}

export function isBotUserAgent(ua?: string): boolean {
  const target = ua ?? (typeof navigator !== 'undefined' ? navigator.userAgent : '');
  if (!target) return false;
  return BOT_USER_AGENT_REGEX.test(target);
}

export function detectDeviceType(ua?: string, viewportWidth?: number): DeviceType {
  const target = ua ?? (typeof navigator !== 'undefined' ? navigator.userAgent : '');
  const width =
    viewportWidth ?? (typeof window !== 'undefined' ? window.innerWidth : 1280);

  if (/ipad|tablet|playbook|silk/i.test(target) || (/android/i.test(target) && !/mobile/i.test(target))) {
    return 'tablet';
  }
  if (/mobi|iphone|ipod|android.*mobile|windows phone/i.test(target) || width < 768) {
    return 'mobile';
  }
  if (width >= 768 && width < 1024 && /touch/i.test(target)) {
    return 'tablet';
  }
  return 'desktop';
}

export function detectBrowserName(ua?: string): string {
  const target = ua ?? (typeof navigator !== 'undefined' ? navigator.userAgent : '');
  if (!target) return 'Other';
  if (/edg\//i.test(target)) return 'Edge';
  if (/opr\//i.test(target) || /opera/i.test(target)) return 'Opera';
  if (/samsungbrowser/i.test(target)) return 'Samsung Internet';
  if (/firefox|fxios/i.test(target)) return 'Firefox';
  if (/chrome|crios/i.test(target)) return 'Chrome';
  if (/safari/i.test(target)) return 'Safari';
  return 'Other';
}

export function normalizeReferrer(rawReferrer?: string, currentHost?: string, search = ''): string {
  try {
    if (search) {
      const params = new URLSearchParams(search);
      const utmSource = (params.get('utm_source') ?? '').trim().toLowerCase();
      if (utmSource.includes('instagram') || utmSource === 'ig') return 'Instagram';
      if (utmSource.includes('whatsapp') || utmSource === 'wa') return 'WhatsApp';
      if (utmSource.includes('google')) return 'Google';
    }
  } catch {
    // Ignore malformed query strings
  }

  const ref = (rawReferrer ?? (typeof document !== 'undefined' ? document.referrer : '')).trim();
  if (!ref) return 'Direct';

  try {
    const parsed = new URL(ref);
    const host = parsed.hostname.toLowerCase();
    const ownHost = (
      currentHost ?? (typeof window !== 'undefined' ? window.location.hostname : '')
    ).toLowerCase();

    if (ownHost && host === ownHost) return 'Direct';
    if (host.includes('google.')) return 'Google';
    if (host.includes('instagram.') || host === 'l.instagram.com') return 'Instagram';
    if (host.includes('whatsapp.') || host === 'wa.me') return 'WhatsApp';
    return host.replace(/^www\./, '');
  } catch {
    return 'Other';
  }
}

async function shouldSkipTracking(path: string): Promise<boolean> {
  if (typeof window === 'undefined') return true;
  if (!isSupabaseConfigured || !supabase) return true;
  if (path.startsWith('/admin')) return true;
  if (isDoNotTrackEnabled()) return true;
  if (isBotUserAgent()) return true;

  try {
    const { data } = await supabase.auth.getSession();
    if (data.session?.user) {
      return true;
    }
  } catch {
    // If session read fails cleanly fall through or avoid blocking
  }

  return false;
}

export async function trackPageView(explicitPath?: string): Promise<void> {
  try {
    const path =
      explicitPath ??
      (typeof window !== 'undefined' ? window.location.pathname || '/' : '/');

    if (await shouldSkipTracking(path)) return;

    const now = Date.now();
    if (path === lastPageViewPath && now - lastPageViewAt < 2000) {
      return;
    }
    lastPageViewPath = path;
    lastPageViewAt = now;

    const visitorId = getOrCreateVisitorId();
    const sessionId = getOrCreateSessionId();
    if (!visitorId || !sessionId || !supabase) return;

    await supabase.from('page_views').insert({
      path,
      visitor_id: visitorId,
      session_id: sessionId,
      referrer: normalizeReferrer(
        document.referrer,
        window.location.hostname,
        window.location.search,
      ),
      device_type: detectDeviceType(),
      browser: detectBrowserName(),
      country: null,
    });
  } catch {
    // Never slow down or break the public site
  }
}

export async function trackSiteEvent(
  eventName: AnalyticsEventName,
  label = '',
  explicitPath?: string,
): Promise<void> {
  try {
    const path =
      explicitPath ??
      (typeof window !== 'undefined' ? window.location.pathname || '/' : '/');

    if (await shouldSkipTracking(path)) return;

    const visitorId = getOrCreateVisitorId();
    if (!visitorId || !supabase) return;

    await supabase.from('site_events').insert({
      event_name: eventName,
      path,
      label: label.trim().slice(0, 160),
      visitor_id: visitorId,
    });
  } catch {
    // Never slow down or break the public site
  }
}

export function resetAnalyticsDeduplicationForTest(): void {
  lastPageViewPath = '';
  lastPageViewAt = 0;
}
