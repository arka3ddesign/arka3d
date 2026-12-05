import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../src/App';
import { AdminDashboardPage } from '../src/admin/pages/AdminDashboardPage';
import { Portfolio } from '../src/components/Portfolio';
import { Testimonials } from '../src/components/Testimonials';
import { compressImageFile } from '../src/lib/imageCompression';
import * as cmsApi from '../src/services/cmsApi';
import type { ClientPerspectiveRow, PortfolioProjectRow } from '../src/types/cms';

let mockAuthState = {
  session: null as { user: { id: string; email: string } } | null,
  user: null as { id: string; email: string } | null,
  loading: false,
  isConfigured: true,
  passwordRecovery: false,
  signIn: vi.fn(async () => ({ error: null })),
  signOut: vi.fn(async () => {}),
  requestPasswordReset: vi.fn(async () => ({ error: null })),
  updatePassword: vi.fn(async () => ({ error: null })),
  clearPasswordRecovery: vi.fn(),
};

vi.mock('../src/admin/context/AuthContext', () => ({
  AuthProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  useAuth: () => mockAuthState,
}));

vi.mock('../src/lib/supabase', async () => {
  const actual = await vi.importActual<typeof import('../src/lib/supabase')>('../src/lib/supabase');
  return {
    ...actual,
    isSupabaseConfigured: false,
    supabase: null,
  };
});

describe('ARKA Studio Admin & Public Fallback', () => {
  let portfolioStore: PortfolioProjectRow[];
  let perspectiveStore: ClientPerspectiveRow[];

  beforeEach(() => {
    mockAuthState = {
      session: { user: { id: 'admin-1', email: 'admin@arka3d.test' } },
      user: { id: 'admin-1', email: 'admin@arka3d.test' },
      loading: false,
      isConfigured: true,
      passwordRecovery: false,
      signIn: vi.fn(async () => ({ error: null })),
      signOut: vi.fn(async () => {}),
      requestPasswordReset: vi.fn(async () => ({ error: null })),
      updatePassword: vi.fn(async () => ({ error: null })),
      clearPasswordRecovery: vi.fn(),
    };

    portfolioStore = [
      {
        id: 'p-1',
        title: 'Kochi Courtyard Villa',
        category: 'Living Room',
        description: 'Warm timber living room designed in photorealistic 3D.',
        location: 'Kochi, Kerala',
        year: '2026',
        cover_image_url: 'https://cdn.example.com/cover-1.jpg',
        gallery_image_urls: ['https://cdn.example.com/gallery-1.jpg'],
        featured: true,
        sort_order: 0,
        created_at: '2026-12-01T10:00:00Z',
      },
      {
        id: 'p-2',
        title: 'Thrissur Modular Kitchen',
        category: 'Kitchen',
        description: 'U-shaped matte grey cabinetry and quartz island countertop.',
        location: 'Thrissur, Kerala',
        year: '2025',
        cover_image_url: 'https://cdn.example.com/cover-2.jpg',
        gallery_image_urls: [],
        featured: true,
        sort_order: 1,
        created_at: '2026-12-01T09:00:00Z',
      },
    ];

    perspectiveStore = [
      {
        id: 'c-1',
        client_name: 'Meera & Arun Krishnan',
        client_role_or_location: 'Residential Turnkey · Kochi',
        quote: 'Walking through our villa in 3D removed every single surprise during execution.',
        rating: 5,
        photo_url: null,
        published: true,
        sort_order: 0,
        created_at: '2026-12-01T10:00:00Z',
      },
      {
        id: 'c-2',
        client_name: 'Sanjay Menon',
        client_role_or_location: 'Corporate Office · Trivandrum',
        quote: 'Delivered crisp architectural lighting studies on an aggressive schedule.',
        rating: 4,
        photo_url: null,
        published: false,
        sort_order: 1,
        created_at: '2026-12-01T09:00:00Z',
      },
    ];

    vi.spyOn(cmsApi, 'fetchAllPortfolioProjects').mockImplementation(async () => [...portfolioStore]);
    vi.spyOn(cmsApi, 'createPortfolioProject').mockImplementation(async (input) => {
      const created: PortfolioProjectRow = {
        ...input,
        id: `p-${Date.now()}`,
        sort_order: input.sort_order ?? portfolioStore.length,
        created_at: new Date().toISOString(),
      };
      portfolioStore = [...portfolioStore, created];
      return created;
    });
    vi.spyOn(cmsApi, 'updatePortfolioProject').mockImplementation(async (id, input) => {
      const existing = portfolioStore.find((p) => p.id === id);
      if (!existing) throw new Error('Not found');
      const updated = { ...existing, ...input };
      portfolioStore = portfolioStore.map((p) => (p.id === id ? updated : p));
      return updated;
    });
    vi.spyOn(cmsApi, 'deletePortfolioProject').mockImplementation(async (row) => {
      portfolioStore = portfolioStore.filter((p) => p.id !== row.id);
    });
    vi.spyOn(cmsApi, 'reorderPortfolioProjects').mockImplementation(async (rows) => {
      portfolioStore = rows.map((row, idx) => ({ ...row, sort_order: idx }));
    });
    vi.spyOn(cmsApi, 'uploadSiteMediaImage').mockImplementation(async (file, folder) => ({
      url: `https://cdn.example.com/${folder}/${file.name}`,
      originalBytes: file.size,
      compressedBytes: Math.max(1000, Math.round(file.size * 0.5)),
    }));

    vi.spyOn(cmsApi, 'fetchAllPerspectives').mockImplementation(async () => [...perspectiveStore]);
    vi.spyOn(cmsApi, 'createClientPerspective').mockImplementation(async (input) => {
      const created: ClientPerspectiveRow = {
        ...input,
        id: `c-${Date.now()}`,
        sort_order: input.sort_order ?? perspectiveStore.length,
        created_at: new Date().toISOString(),
      };
      perspectiveStore = [...perspectiveStore, created];
      return created;
    });
    vi.spyOn(cmsApi, 'updateClientPerspective').mockImplementation(async (id, input) => {
      const existing = perspectiveStore.find((p) => p.id === id);
      if (!existing) throw new Error('Not found');
      const updated = { ...existing, ...input };
      perspectiveStore = perspectiveStore.map((p) => (p.id === id ? updated : p));
      return updated;
    });
    vi.spyOn(cmsApi, 'deleteClientPerspective').mockImplementation(async (row) => {
      perspectiveStore = perspectiveStore.filter((p) => p.id !== row.id);
    });
    vi.spyOn(cmsApi, 'reorderClientPerspectives').mockImplementation(async (rows) => {
      perspectiveStore = rows.map((row, idx) => ({ ...row, sort_order: idx }));
    });
  });

  it('redirects unauthenticated /admin visits to /admin/login with noindex meta tags', async () => {
    mockAuthState.session = null;
    mockAuthState.user = null;

    render(
      <MemoryRouter initialEntries={['/admin']}>
        <App />
      </MemoryRouter>,
    );

    expect(await screen.findByRole('heading', { name: /Studio Sign In/i })).toBeInTheDocument();
    const robotsMeta = document.querySelector('meta[name="robots"]');
    expect(robotsMeta?.getAttribute('content')).toContain('noindex');
  });

  it('adds, edits, toggles, reorders, and deletes a Selected Portfolio project', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/admin']}>
        <AdminDashboardPage />
      </MemoryRouter>,
    );

    expect(await screen.findByText('Kochi Courtyard Villa')).toBeInTheDocument();

    // ADD
    await user.click(screen.getByRole('button', { name: /Add Project/i }));
    const modal = await screen.findByRole('dialog');

    // Check validation error if submitted empty
    await user.click(within(modal).getByRole('button', { name: /Create Project/i }));
    expect(await within(modal).findByText(/Enter a project title/i)).toBeInTheDocument();

    await user.type(within(modal).getByLabelText(/Project Title/i), 'Calicut Terrace Suite');
    await user.selectOptions(within(modal).getByLabelText(/Category/i), 'Bedroom');
    await user.type(within(modal).getByLabelText(/Location/i), 'Kozhikode, Kerala');
    await user.type(
      within(modal).getByLabelText(/Description/i),
      'Minimalist master suite rendered with indirect cove illumination and linen textures.',
    );

    const coverFile = new File(['cover-bytes'], 'suite-cover.jpg', { type: 'image/jpeg' });
    await user.upload(within(modal).getByLabelText(/Cover Image/i), coverFile);
    await waitFor(() => {
      expect(within(modal).getByAltText(/Cover Image preview/i)).toBeInTheDocument();
    });

    const galleryFiles = [
      new File(['g1'], 'angle-1.jpg', { type: 'image/jpeg' }),
      new File(['g2'], 'angle-2.webp', { type: 'image/webp' }),
    ];
    await user.upload(within(modal).getByLabelText(/Gallery Images/i), galleryFiles);
    await waitFor(() => {
      expect(within(modal).getByText(/Uploaded 2 gallery images/i)).toBeInTheDocument();
    });

    await user.click(within(modal).getByRole('button', { name: /Create Project/i }));
    expect(await screen.findByText('Calicut Terrace Suite')).toBeInTheDocument();

    // EDIT
    await user.click(screen.getByRole('button', { name: /Edit Calicut Terrace Suite/i }));
    const editModal = await screen.findByRole('dialog');
    const titleInput = within(editModal).getByLabelText(/Project Title/i);
    await user.clear(titleInput);
    await user.type(titleInput, 'Calicut Master Retreat');
    await user.click(within(editModal).getByRole('button', { name: /Save Changes/i }));

    expect(await screen.findByText('Calicut Master Retreat')).toBeInTheDocument();
    expect(screen.queryByText('Calicut Terrace Suite')).not.toBeInTheDocument();

    // TOGGLE SHOW/HIDE
    await user.click(screen.getByRole('button', { name: /Hide Calicut Master Retreat/i }));
    expect(await screen.findByRole('button', { name: /Show Calicut Master Retreat/i })).toBeInTheDocument();

    // REORDER
    await user.click(screen.getByRole('button', { name: /Move Calicut Master Retreat up/i }));
    await waitFor(() => {
      expect(cmsApi.reorderPortfolioProjects).toHaveBeenCalled();
    });

    // DELETE WITH CONFIRMATION
    await user.click(screen.getByRole('button', { name: /Delete Calicut Master Retreat/i }));
    const confirmModal = await screen.findByRole('dialog', { name: /Delete Portfolio Project/i });
    await user.click(within(confirmModal).getByRole('button', { name: /^Delete$/i }));

    await waitFor(() => {
      expect(screen.queryByText('Calicut Master Retreat')).not.toBeInTheDocument();
    });
  });

  it('adds, edits, toggles, reorders, and deletes a Client Perspective item', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/admin']}>
        <AdminDashboardPage />
      </MemoryRouter>,
    );

    await user.click(screen.getByRole('tab', { name: /Client Perspectives/i }));
    expect(await screen.findByText('Meera & Arun Krishnan')).toBeInTheDocument();

    // ADD
    await user.click(screen.getByRole('button', { name: /Add Perspective/i }));
    const modal = await screen.findByRole('dialog');

    await user.type(within(modal).getByLabelText(/Client Name/i), 'Deepak Varghese');
    await user.type(
      within(modal).getByLabelText(/Project Type or Location/i),
      'Villa Interiors · Kottayam',
    );
    await user.type(
      within(modal).getByLabelText(/Client Quote/i),
      'Every lighting fixture and wardrobe finish turned out identical to the 3D walkthrough.',
    );
    await user.click(within(modal).getByRole('button', { name: /Set rating to 4 stars/i }));
    await user.click(within(modal).getByRole('button', { name: /Create Perspective/i }));

    expect(await screen.findByText('Deepak Varghese')).toBeInTheDocument();

    // EDIT
    await user.click(screen.getByRole('button', { name: /Edit Deepak Varghese/i }));
    const editModal = await screen.findByRole('dialog');
    const nameInput = within(editModal).getByLabelText(/Client Name/i);
    await user.clear(nameInput);
    await user.type(nameInput, 'Deepak & Maya Varghese');
    await user.click(within(editModal).getByRole('button', { name: /Save Changes/i }));

    expect(await screen.findByText('Deepak & Maya Varghese')).toBeInTheDocument();

    // TOGGLE PUBLISHED/HIDDEN
    await user.click(screen.getByRole('button', { name: /Hide Deepak & Maya Varghese/i }));
    expect(
      await screen.findByRole('button', { name: /Publish Deepak & Maya Varghese/i }),
    ).toBeInTheDocument();

    // REORDER
    await user.click(screen.getByRole('button', { name: /Move Deepak & Maya Varghese up/i }));
    await waitFor(() => {
      expect(cmsApi.reorderClientPerspectives).toHaveBeenCalled();
    });

    // DELETE WITH CONFIRMATION
    await user.click(screen.getByRole('button', { name: /Delete Deepak & Maya Varghese/i }));
    const confirmModal = await screen.findByRole('dialog', { name: /Delete Client Perspective/i });
    await user.click(within(confirmModal).getByRole('button', { name: /^Delete$/i }));

    await waitFor(() => {
      expect(screen.queryByText('Deepak & Maya Varghese')).not.toBeInTheDocument();
    });
  });

  it('validates image file type and 5 MB upload size limit', async () => {
    const oversizedBytes = new Uint8Array(5 * 1024 * 1024 + 128);
    const tooBig = new File([oversizedBytes], 'huge.jpg', { type: 'image/jpeg' });
    await expect(compressImageFile(tooBig)).rejects.toThrow(/exceeds the 5 MB limit/i);

    const invalidType = new File(['%PDF-1.4'], 'floorplan.pdf', { type: 'application/pdf' });
    await expect(compressImageFile(invalidType)).rejects.toThrow(/Upload JPG, PNG, or WebP/i);
  });

  it('renders static fallback Portfolio and Client Perspectives cleanly when Supabase is unconfigured', async () => {
    render(
      <>
        <Portfolio onRequestSimilar={vi.fn()} />
        <Testimonials />
      </>,
    );

    expect(screen.getByText('Living & Pooja Partition')).toBeInTheDocument();
    expect(screen.getByText('Ananya & Vivek Menon')).toBeInTheDocument();
  });

  it('displays Exterior filter chip in order and shows only Exterior projects when selected', async () => {
    const user = userEvent.setup();
    render(<Portfolio onRequestSimilar={vi.fn()} />);

    const tablist = screen.getByRole('tablist', { name: /Filter portfolio by space category/i });
    const tabs = within(tablist).getAllByRole('tab');
    expect(tabs.map((tab) => tab.textContent?.trim())).toEqual([
      'All',
      'Living Room',
      'Bedroom',
      'Kitchen',
      'Office',
      'Exterior',
      '3D Renders',
    ]);

    await user.click(within(tablist).getByRole('tab', { name: 'Exterior' }));

    expect(screen.getByText('Modern Villa — Night Elevation')).toBeInTheDocument();
    expect(screen.queryByText('Living & Pooja Partition')).not.toBeInTheDocument();
    expect(screen.queryByText('U-Shaped Modular Kitchen — Grey & Quartz')).not.toBeInTheDocument();
  });

  it('allows adding a portfolio project with the Exterior category in /admin', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/admin']}>
        <AdminDashboardPage />
      </MemoryRouter>,
    );

    expect(await screen.findByText('Kochi Courtyard Villa')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Add Project/i }));
    const modal = await screen.findByRole('dialog');

    const categorySelect = within(modal).getByLabelText(/Category/i);
    expect(within(categorySelect).getByRole('option', { name: 'Exterior' })).toBeInTheDocument();

    await user.type(within(modal).getByLabelText(/Project Title/i), 'Munnar Hilltop Villa');
    await user.selectOptions(categorySelect, 'Exterior');
    await user.type(within(modal).getByLabelText(/Location/i), 'Munnar, Kerala');
    await user.type(
      within(modal).getByLabelText(/Description/i),
      'Sloped-roof hillside villa facade render with natural stone cladding and terrace lighting.',
    );

    const coverFile = new File(['cover-bytes'], 'munnar-exterior.jpg', { type: 'image/jpeg' });
    await user.upload(within(modal).getByLabelText(/Cover Image/i), coverFile);
    await waitFor(() => {
      expect(within(modal).getByAltText(/Cover Image preview/i)).toBeInTheDocument();
    });

    await user.click(within(modal).getByRole('button', { name: /Create Project/i }));

    expect(await screen.findByText('Munnar Hilltop Villa')).toBeInTheDocument();
    expect(cmsApi.createPortfolioProject).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Munnar Hilltop Villa',
        category: 'Exterior',
      }),
    );
  });

  it('requests a password reset email from /admin/login and updates password on /admin/reset-password', async () => {
    const user = userEvent.setup();
    mockAuthState.session = null;
    mockAuthState.user = null;

    const { unmount } = render(
      <MemoryRouter initialEntries={['/admin/login']}>
        <App />
      </MemoryRouter>,
    );

    await user.click(await screen.findByRole('button', { name: /Forgot password\?/i }));
    expect(await screen.findByRole('heading', { name: /Reset Password/i })).toBeInTheDocument();

    // Regression: returning to sign in must not trigger login form validation
    await user.click(screen.getByRole('button', { name: /Back to Sign In/i }));
    expect(await screen.findByRole('heading', { name: /Studio Sign In/i })).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Forgot password\?/i }));
    expect(await screen.findByRole('heading', { name: /Reset Password/i })).toBeInTheDocument();

    await user.type(screen.getByLabelText(/Admin Email Address/i), 'owner@arka3ddesign.com');
    await user.click(screen.getByRole('button', { name: /Send Reset Link/i }));

    await waitFor(() => {
      expect(mockAuthState.requestPasswordReset).toHaveBeenCalledWith('owner@arka3ddesign.com');
    });
    expect(await screen.findByText(/Recovery link sent to/i)).toBeInTheDocument();

    unmount();

    // Simulate landing back via Supabase PASSWORD_RECOVERY session
    mockAuthState.session = { user: { id: 'admin-1', email: 'owner@arka3ddesign.com' } };
    mockAuthState.user = { id: 'admin-1', email: 'owner@arka3ddesign.com' };
    mockAuthState.passwordRecovery = true;

    render(
      <MemoryRouter initialEntries={['/admin/reset-password']}>
        <App />
      </MemoryRouter>,
    );

    expect(await screen.findByRole('heading', { name: /Set New Password/i })).toBeInTheDocument();

    await user.type(screen.getByLabelText(/^New Password$/i), 'NewStudioPass123');
    await user.type(screen.getByLabelText(/^Confirm New Password$/i), 'DifferentPass');
    await user.click(screen.getByRole('button', { name: /Update Password/i }));
    expect(await screen.findByText(/Passwords do not match/i)).toBeInTheDocument();

    const confirmInput = screen.getByLabelText(/^Confirm New Password$/i);
    await user.clear(confirmInput);
    await user.type(confirmInput, 'NewStudioPass123');
    await user.click(screen.getByRole('button', { name: /Update Password/i }));

    await waitFor(() => {
      expect(mockAuthState.updatePassword).toHaveBeenCalledWith('NewStudioPass123');
    });
    expect(await screen.findByText(/Your studio admin password has been updated/i)).toBeInTheDocument();
  });
});
