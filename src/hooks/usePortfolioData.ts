import { useEffect, useState } from 'react';
import { PORTFOLIO_PROJECTS, type PortfolioProject } from '../data/portfolio';
import { getCachedData, subscribeToCacheInvalidation } from '../lib/cache';
import { isSupabaseConfigured } from '../lib/supabase';
import { fetchFeaturedPortfolioProjects, PORTFOLIO_CACHE_KEY } from '../services/cmsApi';
import type { PortfolioProjectRow, PublicPortfolioItem } from '../types/cms';

function mapStaticToPublic(project: PortfolioProject): PublicPortfolioItem {
  return {
    id: project.id,
    title: project.title,
    category: project.category,
    image: project.image,
    galleryImages: [project.image],
    alt: project.alt,
    summary: project.summary || project.description,
    location: project.location,
    year: project.year,
    area: project.area,
    scope: project.scope,
    materials: project.materials,
    is3DRender: project.is3DRender,
  };
}

function mapRowToPublic(row: PortfolioProjectRow): PublicPortfolioItem {
  const allImages = Array.from(
    new Set([row.cover_image_url, ...(row.gallery_image_urls ?? [])].filter(Boolean)),
  );
  return {
    id: row.id,
    title: row.title,
    category: row.category,
    image: row.cover_image_url,
    galleryImages: allImages.length > 0 ? allImages : [row.cover_image_url],
    alt: `${row.title} — ${row.category} visualization${row.location ? ` in ${row.location}` : ''}`,
    summary: row.description,
    location: row.location || 'Kerala, India',
    year: row.year || '',
    scope:
      row.category === '3D Render'
        ? '3D Visualization · Interior Architecture'
        : row.category === 'Exterior'
          ? 'Exterior · Architectural 3D Visualization'
          : `${row.category} · Interior Design & 3D`,
    is3DRender: row.category === '3D Render',
  };
}

const STATIC_FALLBACK: PublicPortfolioItem[] = PORTFOLIO_PROJECTS.map(mapStaticToPublic);

/**
 * Combines live Supabase projects with the existing built-in studio catalog
 * so newly added admin projects appear first without removing previous works.
 */
function mergeWithBuiltInPortfolio(supabaseItems: PublicPortfolioItem[]): PublicPortfolioItem[] {
  if (supabaseItems.length === 0) return STATIC_FALLBACK;

  const seenTitles = new Set(supabaseItems.map((item) => item.title.trim().toLowerCase()));
  const seenImages = new Set(supabaseItems.map((item) => item.image));

  const remainingBuiltIn = STATIC_FALLBACK.filter(
    (item) => !seenTitles.has(item.title.trim().toLowerCase()) && !seenImages.has(item.image),
  );

  return [...supabaseItems, ...remainingBuiltIn];
}

export function usePortfolioData(): {
  projects: PublicPortfolioItem[];
  loading: boolean;
  source: 'supabase' | 'fallback';
} {
  const initialCached = isSupabaseConfigured
    ? getCachedData<PortfolioProjectRow[]>(PORTFOLIO_CACHE_KEY)
    : null;

  const [projects, setProjects] = useState<PublicPortfolioItem[]>(() => {
    if (initialCached && initialCached.length > 0) {
      return mergeWithBuiltInPortfolio(initialCached.map(mapRowToPublic));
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
      setProjects(STATIC_FALLBACK);
      setLoading(false);
      setSource('fallback');
      return;
    }

    let cancelled = false;

    const load = (bypassCache = false) => {
      if (!bypassCache) {
        const cached = getCachedData<PortfolioProjectRow[]>(PORTFOLIO_CACHE_KEY);
        if (cached && cached.length > 0) {
          setProjects(mergeWithBuiltInPortfolio(cached.map(mapRowToPublic)));
          setSource('supabase');
          setLoading(false);
          return;
        }
      }

      if (!bypassCache && (!initialCached || initialCached.length === 0)) {
        setLoading(true);
      }

      fetchFeaturedPortfolioProjects({ bypassCache })
        .then((rows) => {
          if (cancelled) return;
          if (rows.length > 0) {
            setProjects(mergeWithBuiltInPortfolio(rows.map(mapRowToPublic)));
            setSource('supabase');
          } else {
            setProjects(STATIC_FALLBACK);
            setSource('fallback');
          }
        })
        .catch(() => {
          if (cancelled) return;
          setProjects(STATIC_FALLBACK);
          setSource('fallback');
        })
        .finally(() => {
          if (!cancelled) {
            setLoading(false);
          }
        });
    };

    load(false);
    const unsubscribe = subscribeToCacheInvalidation(PORTFOLIO_CACHE_KEY, () => load(true));

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, []);

  return { projects, loading, source };
}
