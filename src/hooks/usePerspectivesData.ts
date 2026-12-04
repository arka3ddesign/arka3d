import { useEffect, useState } from 'react';
import { TESTIMONIALS, type TestimonialItem } from '../data/testimonials';
import { getCachedData, subscribeToCacheInvalidation } from '../lib/cache';
import { isSupabaseConfigured } from '../lib/supabase';
import { fetchPublishedPerspectives, PERSPECTIVES_CACHE_KEY } from '../services/cmsApi';
import type { ClientPerspectiveRow, PublicPerspectiveItem } from '../types/cms';

function mapStaticToPublic(item: TestimonialItem): PublicPerspectiveItem {
  return {
    id: item.id,
    clientName: item.clientName,
    clientRoleOrLocation: `${item.projectInfo} · ${item.location}`,
    quote: item.quote,
    rating: 5,
    photoUrl: null,
  };
}

function mapRowToPublic(row: ClientPerspectiveRow): PublicPerspectiveItem {
  return {
    id: row.id,
    clientName: row.client_name,
    clientRoleOrLocation: row.client_role_or_location,
    quote: row.quote,
    rating: row.rating,
    photoUrl: row.photo_url,
  };
}

const STATIC_FALLBACK: PublicPerspectiveItem[] = TESTIMONIALS.map(mapStaticToPublic);

export function usePerspectivesData(): {
  perspectives: PublicPerspectiveItem[];
  loading: boolean;
  source: 'supabase' | 'fallback';
} {
  const initialCached = isSupabaseConfigured
    ? getCachedData<ClientPerspectiveRow[]>(PERSPECTIVES_CACHE_KEY)
    : null;

  const [perspectives, setPerspectives] = useState<PublicPerspectiveItem[]>(() => {
    if (initialCached && initialCached.length > 0) {
      return initialCached.map(mapRowToPublic);
    }
    return isSupabaseConfigured ? [] : STATIC_FALLBACK;
  });
  const [loading, setLoading] = useState<boolean>(
    isSupabaseConfigured && (!initialCached || initialCached.length === 0),
  );
  const [source, setSource] = useState<'supabase' | 'fallback'>(() =>
    initialCached && initialCached.length > 0 ? 'supabase' : 'fallback',
  );

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setPerspectives(STATIC_FALLBACK);
      setLoading(false);
      setSource('fallback');
      return;
    }

    let cancelled = false;

    const load = (bypassCache = false) => {
      if (!bypassCache) {
        const cached = getCachedData<ClientPerspectiveRow[]>(PERSPECTIVES_CACHE_KEY);
        if (cached && cached.length > 0) {
          setPerspectives(cached.map(mapRowToPublic));
          setSource('supabase');
          setLoading(false);
          return;
        }
      }

      if (!bypassCache && (!initialCached || initialCached.length === 0)) {
        setLoading(true);
      }

      fetchPublishedPerspectives({ bypassCache })
        .then((rows) => {
          if (cancelled) return;
          if (rows.length > 0) {
            setPerspectives(rows.map(mapRowToPublic));
            setSource('supabase');
          } else {
            setPerspectives(STATIC_FALLBACK);
            setSource('fallback');
          }
        })
        .catch(() => {
          if (cancelled) return;
          setPerspectives(STATIC_FALLBACK);
          setSource('fallback');
        })
        .finally(() => {
          if (!cancelled) {
            setLoading(false);
          }
        });
    };

    load(false);
    const unsubscribe = subscribeToCacheInvalidation(PERSPECTIVES_CACHE_KEY, () => load(true));

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, []);

  return { perspectives, loading, source };
}
