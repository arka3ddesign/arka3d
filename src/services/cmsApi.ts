import {
  clearCachedEntry,
  getCachedData,
  invalidateCachedData,
  setCachedData,
} from '../lib/cache';
import { compressImageFile } from '../lib/imageCompression';
import {
  isSupabaseConfigured,
  requireSupabase,
  SUPABASE_STORAGE_BUCKET,
} from '../lib/supabase';
import type {
  ClientPerspectiveInput,
  ClientPerspectiveRow,
  PortfolioProjectInput,
  PortfolioProjectRow,
} from '../types/cms';

export const PORTFOLIO_CACHE_KEY = 'portfolio:featured';
export const PERSPECTIVES_CACHE_KEY = 'perspectives:published';

function extractStoragePathFromPublicUrl(url: string): string | null {
  const marker = `/storage/v1/object/public/${SUPABASE_STORAGE_BUCKET}/`;
  const idx = url.indexOf(marker);
  if (idx === -1) return null;
  const rawPath = url.slice(idx + marker.length).split('?')[0];
  return rawPath ? decodeURIComponent(rawPath) : null;
}

export async function uploadSiteMediaImage(
  file: File,
  folder: 'portfolio' | 'perspectives',
): Promise<{
  url: string;
  originalBytes: number;
  compressedBytes: number;
}> {
  const client = requireSupabase();
  const compressed = await compressImageFile(file);

  const extMatch = compressed.file.name.match(/\.([a-z0-9]+)$/i);
  const ext = extMatch ? extMatch[1].toLowerCase() : 'jpg';
  const uniqueId =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  const objectPath = `${folder}/${Date.now()}-${uniqueId}.${ext}`;

  const { error: uploadError } = await client.storage
    .from(SUPABASE_STORAGE_BUCKET)
    .upload(objectPath, compressed.file, {
      cacheControl: '31536000',
      upsert: false,
      contentType: compressed.file.type,
    });

  if (uploadError) {
    throw new Error(`Upload failed: ${uploadError.message}`);
  }

  const { data } = client.storage.from(SUPABASE_STORAGE_BUCKET).getPublicUrl(objectPath);
  return {
    url: data.publicUrl,
    originalBytes: compressed.originalBytes,
    compressedBytes: compressed.compressedBytes,
  };
}

export async function deleteSiteMediaByUrl(url: string | null | undefined): Promise<void> {
  if (!url || !isSupabaseConfigured) return;
  const path = extractStoragePathFromPublicUrl(url);
  if (!path) return;
  try {
    const client = requireSupabase();
    await client.storage.from(SUPABASE_STORAGE_BUCKET).remove([path]);
  } catch {
    // Storage cleanup is best-effort after database mutation succeeds
  }
}

// ── Portfolio Queries & Mutations ───────────────────────────────────────────

export async function fetchFeaturedPortfolioProjects(options?: {
  bypassCache?: boolean;
}): Promise<PortfolioProjectRow[]> {
  if (!options?.bypassCache) {
    const cached = getCachedData<PortfolioProjectRow[]>(PORTFOLIO_CACHE_KEY);
    if (cached && cached.length > 0) return cached;
  }

  const client = requireSupabase();
  const { data, error } = await client
    .from('portfolio_projects')
    .select('*')
    .eq('featured', true)
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(error.message);
  }

  const rows = (data ?? []) as PortfolioProjectRow[];
  if (rows.length > 0) {
    setCachedData(PORTFOLIO_CACHE_KEY, rows);
  } else {
    clearCachedEntry(PORTFOLIO_CACHE_KEY);
  }
  return rows;
}

export async function fetchAllPortfolioProjects(): Promise<PortfolioProjectRow[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('portfolio_projects')
    .select('*')
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(error.message);
  }
  return (data ?? []) as PortfolioProjectRow[];
}

export async function createPortfolioProject(
  input: PortfolioProjectInput,
): Promise<PortfolioProjectRow> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('portfolio_projects')
    .insert({
      title: input.title.trim(),
      category: input.category,
      description: input.description.trim(),
      location: input.location.trim(),
      year: input.year.trim(),
      cover_image_url: input.cover_image_url.trim(),
      gallery_image_urls: input.gallery_image_urls.filter(Boolean),
      featured: input.featured,
      sort_order: input.sort_order ?? 0,
    })
    .select()
    .single();

  if (error) {
    throw new Error(error.message);
  }
  invalidateCachedData(PORTFOLIO_CACHE_KEY);
  return data as PortfolioProjectRow;
}

export async function updatePortfolioProject(
  id: string,
  input: Partial<PortfolioProjectInput>,
): Promise<PortfolioProjectRow> {
  const client = requireSupabase();
  const payload: Record<string, unknown> = {};
  if (input.title !== undefined) payload.title = input.title.trim();
  if (input.category !== undefined) payload.category = input.category;
  if (input.description !== undefined) payload.description = input.description.trim();
  if (input.location !== undefined) payload.location = input.location.trim();
  if (input.year !== undefined) payload.year = input.year.trim();
  if (input.cover_image_url !== undefined) payload.cover_image_url = input.cover_image_url.trim();
  if (input.gallery_image_urls !== undefined) {
    payload.gallery_image_urls = input.gallery_image_urls.filter(Boolean);
  }
  if (input.featured !== undefined) payload.featured = input.featured;
  if (input.sort_order !== undefined) payload.sort_order = input.sort_order;

  const { data, error } = await client
    .from('portfolio_projects')
    .update(payload)
    .eq('id', id)
    .select()
    .single();

  if (error) {
    throw new Error(error.message);
  }
  invalidateCachedData(PORTFOLIO_CACHE_KEY);
  return data as PortfolioProjectRow;
}

export async function deletePortfolioProject(project: PortfolioProjectRow): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.from('portfolio_projects').delete().eq('id', project.id);
  if (error) {
    throw new Error(error.message);
  }
  invalidateCachedData(PORTFOLIO_CACHE_KEY);

  await Promise.allSettled([
    deleteSiteMediaByUrl(project.cover_image_url),
    ...(project.gallery_image_urls ?? []).map((url) => deleteSiteMediaByUrl(url)),
  ]);
}

export async function reorderPortfolioProjects(orderedRows: PortfolioProjectRow[]): Promise<void> {
  const client = requireSupabase();
  const updates = orderedRows.map((row, index) => {
    if (row.sort_order === index) return Promise.resolve({ error: null });
    return client.from('portfolio_projects').update({ sort_order: index }).eq('id', row.id);
  });

  const results = await Promise.all(updates);
  const failed = results.find((res) => res.error);
  if (failed?.error) {
    throw new Error(failed.error.message);
  }
  invalidateCachedData(PORTFOLIO_CACHE_KEY);
}

// ── Client Perspectives Queries & Mutations ─────────────────────────────────

export async function fetchPublishedPerspectives(options?: {
  bypassCache?: boolean;
}): Promise<ClientPerspectiveRow[]> {
  if (!options?.bypassCache) {
    const cached = getCachedData<ClientPerspectiveRow[]>(PERSPECTIVES_CACHE_KEY);
    if (cached && cached.length > 0) return cached;
  }

  const client = requireSupabase();
  const { data, error } = await client
    .from('client_perspectives')
    .select('*')
    .eq('published', true)
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(error.message);
  }

  const rows = (data ?? []) as ClientPerspectiveRow[];
  if (rows.length > 0) {
    setCachedData(PERSPECTIVES_CACHE_KEY, rows);
  } else {
    clearCachedEntry(PERSPECTIVES_CACHE_KEY);
  }
  return rows;
}

export async function fetchAllPerspectives(): Promise<ClientPerspectiveRow[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('client_perspectives')
    .select('*')
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(error.message);
  }
  return (data ?? []) as ClientPerspectiveRow[];
}

export async function createClientPerspective(
  input: ClientPerspectiveInput,
): Promise<ClientPerspectiveRow> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('client_perspectives')
    .insert({
      client_name: input.client_name.trim(),
      client_role_or_location: input.client_role_or_location.trim(),
      quote: input.quote.trim(),
      rating: input.rating,
      photo_url: input.photo_url ? input.photo_url.trim() : null,
      published: input.published,
      sort_order: input.sort_order ?? 0,
    })
    .select()
    .single();

  if (error) {
    throw new Error(error.message);
  }
  invalidateCachedData(PERSPECTIVES_CACHE_KEY);
  return data as ClientPerspectiveRow;
}

export async function updateClientPerspective(
  id: string,
  input: Partial<ClientPerspectiveInput>,
): Promise<ClientPerspectiveRow> {
  const client = requireSupabase();
  const payload: Record<string, unknown> = {};
  if (input.client_name !== undefined) payload.client_name = input.client_name.trim();
  if (input.client_role_or_location !== undefined) {
    payload.client_role_or_location = input.client_role_or_location.trim();
  }
  if (input.quote !== undefined) payload.quote = input.quote.trim();
  if (input.rating !== undefined) payload.rating = input.rating;
  if (input.photo_url !== undefined) {
    payload.photo_url = input.photo_url ? input.photo_url.trim() : null;
  }
  if (input.published !== undefined) payload.published = input.published;
  if (input.sort_order !== undefined) payload.sort_order = input.sort_order;

  const { data, error } = await client
    .from('client_perspectives')
    .update(payload)
    .eq('id', id)
    .select()
    .single();

  if (error) {
    throw new Error(error.message);
  }
  invalidateCachedData(PERSPECTIVES_CACHE_KEY);
  return data as ClientPerspectiveRow;
}

export async function deleteClientPerspective(perspective: ClientPerspectiveRow): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.from('client_perspectives').delete().eq('id', perspective.id);
  if (error) {
    throw new Error(error.message);
  }
  invalidateCachedData(PERSPECTIVES_CACHE_KEY);

  if (perspective.photo_url) {
    await deleteSiteMediaByUrl(perspective.photo_url);
  }
}

export async function reorderClientPerspectives(orderedRows: ClientPerspectiveRow[]): Promise<void> {
  const client = requireSupabase();
  const updates = orderedRows.map((row, index) => {
    if (row.sort_order === index) return Promise.resolve({ error: null });
    return client.from('client_perspectives').update({ sort_order: index }).eq('id', row.id);
  });

  const results = await Promise.all(updates);
  const failed = results.find((res) => res.error);
  if (failed?.error) {
    throw new Error(failed.error.message);
  }
  invalidateCachedData(PERSPECTIVES_CACHE_KEY);
}
