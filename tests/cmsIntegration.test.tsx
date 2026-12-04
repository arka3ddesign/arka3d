import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Portfolio } from '../src/components/Portfolio';
import { Testimonials } from '../src/components/Testimonials';
import { invalidateCachedData } from '../src/lib/cache';
import { compressImageFile } from '../src/lib/imageCompression';

type QueryResult = { data: unknown; error: { message: string } | null };

let portfolioResponse: QueryResult = { data: [], error: null };
let perspectivesResponse: QueryResult = { data: [], error: null };
let portfolioFetchCount = 0;
let perspectivesFetchCount = 0;

function makeQueryChain(table: string) {
  const chain = {
    select: () => chain,
    eq: () => chain,
    order: () => chain,
    then: (resolve: (val: QueryResult) => unknown, reject?: (reason: unknown) => unknown) => {
      if (table === 'portfolio_projects') {
        portfolioFetchCount += 1;
        return Promise.resolve(portfolioResponse).then(resolve, reject);
      }
      if (table === 'client_perspectives') {
        perspectivesFetchCount += 1;
        return Promise.resolve(perspectivesResponse).then(resolve, reject);
      }
      return Promise.resolve({ data: [], error: null }).then(resolve, reject);
    },
  };
  return chain;
}

vi.mock('../src/lib/supabase', () => ({
  SUPABASE_STORAGE_BUCKET: 'site-media',
  isSupabaseConfigured: true,
  requireSupabase: () => ({
    from: (table: string) => makeQueryChain(table),
  }),
  supabase: {
    from: (table: string) => makeQueryChain(table),
  },
}));

describe('Supabase Public Integration, Caching & Compression', () => {
  beforeEach(() => {
    invalidateCachedData();
    window.localStorage.clear();
    window.sessionStorage.clear();
    portfolioFetchCount = 0;
    perspectivesFetchCount = 0;
  });

  it('loads featured portfolio and published perspectives from Supabase and serves multi-image lightbox', async () => {
    const user = userEvent.setup();

    portfolioResponse = {
      data: [
        {
          id: 'live-1',
          title: 'Panampilly Penthouse Lounge',
          category: 'Living Room',
          description: 'Custom teak lounge with diffused cove lighting and multiple gallery angles.',
          location: 'Kochi, Kerala',
          year: '2026',
          cover_image_url: 'https://cdn.example.com/penthouse-cover.jpg',
          gallery_image_urls: [
            'https://cdn.example.com/penthouse-angle-2.jpg',
            'https://cdn.example.com/penthouse-angle-3.jpg',
          ],
          featured: true,
          sort_order: 0,
          created_at: '2026-12-03T10:00:00Z',
        },
      ],
      error: null,
    };

    perspectivesResponse = {
      data: [
        {
          id: 'persp-1',
          client_name: 'Dr. Kavitha & Mohan Nair',
          client_role_or_location: 'Luxury Residence · Thrissur',
          quote: 'Every texture matched the 3D render down to the fluted oak joinery.',
          rating: 5,
          photo_url: 'https://cdn.example.com/client-kavitha.jpg',
          published: true,
          sort_order: 0,
          created_at: '2026-12-03T10:00:00Z',
        },
      ],
      error: null,
    };

    const { rerender } = render(
      <>
        <Portfolio onRequestSimilar={vi.fn()} />
        <Testimonials />
      </>,
    );

    expect(await screen.findByText('Panampilly Penthouse Lounge')).toBeInTheDocument();
    expect(screen.getByText('Living & Pooja Partition')).toBeInTheDocument();
    expect(await screen.findByText('Dr. Kavitha & Mohan Nair')).toBeInTheDocument();
    expect(screen.getByLabelText('5 out of 5 stars')).toBeInTheDocument();

    // Open lightbox and verify multi-image gallery thumbnails work
    await user.click(screen.getByRole('button', { name: /Inspect Panampilly Penthouse Lounge/i }));
    const thumb2 = await screen.findByRole('button', {
      name: /View image 2 of Panampilly Penthouse Lounge/i,
    });
    await user.click(thumb2);
    const lightbox = screen.getByRole('dialog');
    expect(lightbox.querySelector('img')?.getAttribute('src')).toBe(
      'https://cdn.example.com/penthouse-angle-2.jpg',
    );

    // Remount and verify cached results prevent redundant fetches
    rerender(
      <>
        <Portfolio key="p-remount" onRequestSimilar={vi.fn()} />
        <Testimonials key="t-remount" />
      </>,
    );

    await waitFor(() => {
      expect(screen.getByText('Panampilly Penthouse Lounge')).toBeInTheDocument();
    });
    expect(portfolioFetchCount).toBe(1);
    expect(perspectivesFetchCount).toBe(1);
  });

  it('falls back to built-in static data if Supabase returns empty tables or errors', async () => {
    portfolioResponse = { data: [], error: null };
    perspectivesResponse = { data: null, error: { message: 'Network unavailable' } };

    const { unmount } = render(
      <>
        <Portfolio onRequestSimilar={vi.fn()} />
        <Testimonials />
      </>,
    );

    expect(await screen.findByText('Living & Pooja Partition')).toBeInTheDocument();
    expect(await screen.findByText('Ananya & Vivek Menon')).toBeInTheDocument();

    unmount();

    // Regression: empty [] response must NOT be cached so newly added portfolio projects appear immediately
    portfolioResponse = {
      data: [
        {
          id: 'new-1',
          title: 'Newly Added Kitchen Render',
          category: 'Kitchen',
          description: 'Fresh modular kitchen added from Admin.',
          location: 'Kerala',
          year: '2026',
          cover_image_url: 'https://cdn.example.com/kitchen-new.jpg',
          gallery_image_urls: [],
          featured: true,
          sort_order: 0,
          created_at: '2026-12-04T10:00:00Z',
        },
      ],
      error: null,
    };

    render(<Portfolio onRequestSimilar={vi.fn()} />);
    expect(await screen.findByText('Newly Added Kitchen Render')).toBeInTheDocument();
    expect(screen.getByText('Living & Pooja Partition')).toBeInTheDocument();
  });

  it('downscales oversized images to 1600px wide before upload', async () => {
    const createObjectUrlSpy = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock-url');
    const revokeObjectUrlSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});

    const OriginalImage = window.Image;
    class MockImage {
      naturalWidth = 3200;
      naturalHeight = 1800;
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      set src(_val: string) {
        queueMicrotask(() => this.onload?.());
      }
    }
    Object.defineProperty(window, 'Image', { writable: true, value: MockImage });

    const drawImageSpy = vi.fn();
    let capturedCanvasWidth = 0;
    let capturedCanvasHeight = 0;
    const origCreateElement = document.createElement.bind(document);
    const createElementSpy = vi.spyOn(document, 'createElement').mockImplementation((tag: string) => {
      if (tag === 'canvas') {
        const fakeCanvas = {
          _w: 0,
          _h: 0,
          set width(v: number) {
            this._w = v;
            capturedCanvasWidth = v;
          },
          get width() {
            return this._w;
          },
          set height(v: number) {
            this._h = v;
            capturedCanvasHeight = v;
          },
          get height() {
            return this._h;
          },
          getContext: () => ({
            imageSmoothingEnabled: true,
            imageSmoothingQuality: 'high',
            drawImage: drawImageSpy,
          }),
          toBlob: (cb: (blob: Blob | null) => void, type: string) => {
            cb(new Blob(['compressed-data'], { type }));
          },
        };
        return fakeCanvas as unknown as HTMLElement;
      }
      return origCreateElement(tag);
    });

    try {
      const largeBytes = new Uint8Array(250_000);
      const largeFile = new File([largeBytes], 'render-4k.png', { type: 'image/png' });
      const result = await compressImageFile(largeFile);

      expect(capturedCanvasWidth).toBe(1600);
      expect(capturedCanvasHeight).toBe(900);
      expect(drawImageSpy).toHaveBeenCalledTimes(1);
      expect(result.width).toBe(1600);
      expect(result.height).toBe(900);
      expect(result.compressedBytes).toBeLessThan(result.originalBytes);
    } finally {
      Object.defineProperty(window, 'Image', { writable: true, value: OriginalImage });
      createObjectUrlSpy.mockRestore();
      revokeObjectUrlSpy.mockRestore();
      createElementSpy.mockRestore();
    }
  });
});
