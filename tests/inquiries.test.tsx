import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AdminDashboardPage } from '../src/admin/pages/AdminDashboardPage';
import { Contact } from '../src/components/Contact';
import type { InquiryRow, InquiryStatus } from '../src/types/cms';

let mockInquiriesTable: InquiryRow[] = [];
let shouldSupabaseInsertFail = false;
let lastInsertedPayload: Record<string, unknown> | null = null;
let insertHadSelectCalled = false;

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

vi.mock('../src/lib/supabase', () => ({
  SUPABASE_STORAGE_BUCKET: 'site-media',
  isSupabaseConfigured: true,
  requireSupabase: () => ({
    from: (table: string) => {
      if (table === 'inquiries') {
        return {
          insert: (payload: Record<string, unknown>) => {
            lastInsertedPayload = payload;
            const result = shouldSupabaseInsertFail
              ? { error: { message: 'Supabase insert failed' } }
              : (() => {
                  const newRow: InquiryRow = {
                    id: `inq-${Date.now()}`,
                    created_at: new Date().toISOString(),
                    name: String(payload.name ?? ''),
                    phone: String(payload.phone ?? ''),
                    email: String(payload.email ?? ''),
                    project_type: String(payload.project_type ?? ''),
                    budget: String(payload.budget ?? ''),
                    message: String(payload.message ?? ''),
                    status: (payload.status as InquiryStatus) ?? 'new',
                  };
                  mockInquiriesTable = [newRow, ...mockInquiriesTable];
                  return { error: null };
                })();

            const promise = Promise.resolve(result) as Promise<{ error: { message: string } | null }> & {
              select?: () => Promise<unknown>;
            };
            promise.select = async () => {
              insertHadSelectCalled = true;
              return result;
            };
            return promise;
          },
          select: (_cols?: string, opts?: { count?: string; head?: boolean }) => {
            if (opts?.head) {
              return {
                eq: async (_col: string, val: string) => ({
                  count: mockInquiriesTable.filter((row) => row.status === val).length,
                  error: null,
                }),
              };
            }
            return {
              order: async (_col: string, _orderOpts?: { ascending?: boolean }) => ({
                data: [...mockInquiriesTable].sort(
                  (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
                ),
                error: null,
              }),
            };
          },
          update: (payload: { status: InquiryStatus }) => ({
            eq: (_col: string, id: string) => ({
              select: () => ({
                single: async () => {
                  const target = mockInquiriesTable.find((row) => row.id === id);
                  if (!target) return { data: null, error: { message: 'Not found' } };
                  const updated: InquiryRow = { ...target, status: payload.status };
                  mockInquiriesTable = mockInquiriesTable.map((row) =>
                    row.id === id ? updated : row,
                  );
                  return { data: updated, error: null };
                },
              }),
            }),
          }),
          delete: () => ({
            eq: async (_col: string, id: string) => {
              mockInquiriesTable = mockInquiriesTable.filter((row) => row.id !== id);
              return { error: null };
            },
          }),
        };
      }
      return {
        select: () => ({
          order: () => ({
            order: async () => ({ data: [], error: null }),
          }),
        }),
      };
    },
  }),
  get supabase() {
    return this.requireSupabase();
  },
}));

describe('Contact Form (Web3Forms + Supabase) & Admin Inquiries Tab', () => {
  beforeEach(() => {
    vi.stubEnv('VITE_WEB3FORMS_KEY', 'test-web3forms-access-key');
    shouldSupabaseInsertFail = false;
    lastInsertedPayload = null;
    insertHadSelectCalled = false;
    mockInquiriesTable = [
      {
        id: 'inq-1',
        created_at: '2026-12-05T10:00:00Z',
        name: 'Rahul Nair',
        phone: '+91 9876543210',
        email: 'rahul@example.com',
        project_type: 'Residential Interior',
        budget: '₹12L – ₹25 Lakhs',
        message: 'Looking for full 3D design and turnkey execution for a 3BHK flat in Kochi.',
        status: 'new',
      },
      {
        id: 'inq-2',
        created_at: '2026-12-04T09:00:00Z',
        name: 'Sneha Varghese',
        phone: '+91 9123456789',
        email: '',
        project_type: 'Modular Kitchen & Wardrobe',
        budget: '₹5L – ₹12 Lakhs',
        message: 'Need modular kitchen 3D layout for our residence in Thrissur.',
        status: 'new',
      },
    ];
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('validates name + phone or email, prevents double submit, submits to Web3Forms & Supabase without demo preview', async () => {
    const user = userEvent.setup();

    let resolveFetch: ((value: Response) => void) | undefined;
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(
      () =>
        new Promise<Response>((resolve) => {
          resolveFetch = resolve;
        }),
    );

    render(<Contact prefill={null} />);

    // Submitting empty form triggers validation errors
    await user.click(screen.getByRole('button', { name: /Request Free Consultation/i }));
    expect(await screen.findByText(/Please enter your full name/i)).toBeInTheDocument();
    expect(screen.getByText(/Please enter a phone number or email address/i)).toBeInTheDocument();

    // Fill name + valid phone ONLY (email left blank) + project details
    await user.type(screen.getByLabelText(/Full Name/i), 'Anoop Menon');
    await user.type(screen.getByLabelText(/Phone \/ WhatsApp/i), '+91 9847012345');
    await user.selectOptions(screen.getByLabelText(/Project Type/i), 'Residential Interior');
    await user.selectOptions(screen.getByLabelText(/Budget Range/i), '₹12L – ₹25 Lakhs');
    await user.type(
      screen.getByLabelText(/Project Brief/i),
      '3BHK apartment in Panampilly Nagar needing 3D renders.',
    );

    const submitButton = screen.getByRole('button', { name: /Request Free Consultation/i });
    await user.click(submitButton);

    // Loading state disables button and prevents double submits
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Sending Request/i })).toBeDisabled();
    });
    fireEvent.submit(submitButton.closest('form')!);
    expect(fetchSpy).toHaveBeenCalledTimes(1);

    // Verify Web3Forms request payload & subject
    const [url, init] = fetchSpy.mock.calls[0];
    expect(url).toBe('https://api.web3forms.com/submit');
    const body = JSON.parse(String(init?.body));
    expect(body).toMatchObject({
      access_key: 'test-web3forms-access-key',
      subject: 'New consultation request from Anoop Menon - ARKA 3D DESIGN',
      name: 'Anoop Menon',
      phone: '+91 9847012345',
      project_type: 'Residential Interior',
      budget_range: '₹12L – ₹25 Lakhs',
      message: '3BHK apartment in Panampilly Nagar needing 3D renders.',
      botcheck: '',
    });
    expect(body.email).toBeUndefined();

    // Resolve Web3Forms response
    resolveFetch?.(
      new Response(JSON.stringify({ success: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    expect(await screen.findByText(/Consultation request received\./i)).toBeInTheDocument();
    expect(screen.queryByText(/Demo Form Preview Mode/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Send via Email Client/i)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Submit Another Inquiry/i })).toBeInTheDocument();

    // Supabase insert ran without .select() (anon insert-only safe)
    expect(insertHadSelectCalled).toBe(false);
    expect(lastInsertedPayload).toMatchObject({
      name: 'Anoop Menon',
      phone: '+91 9847012345',
      project_type: 'Residential Interior',
      budget: '₹12L – ₹25 Lakhs',
      status: 'new',
    });
  });

  it('still succeeds via Web3Forms if Supabase insert fails, and shows Retry if both fail', async () => {
    const user = userEvent.setup();
    shouldSupabaseInsertFail = true;

    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ success: true }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      )
      .mockRejectedValueOnce(new Error('Network down'))
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ success: true }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      );

    render(<Contact prefill={null} />);

    await user.type(screen.getByLabelText(/Full Name/i), 'Divya Kurian');
    await user.type(screen.getByLabelText(/Email Address/i), 'divya@example.com');
    await user.selectOptions(screen.getByLabelText(/Project Type/i), '3D Visualization Only');
    await user.selectOptions(screen.getByLabelText(/Budget Range/i), 'Consultation / 3D Only');
    await user.type(screen.getByLabelText(/Project Brief/i), 'Exterior 3D visualization in Kottayam.');

    // First submit: Supabase fails, Web3Forms succeeds -> inquiry is NOT lost
    await user.click(screen.getByRole('button', { name: /Request Free Consultation/i }));
    expect(await screen.findByText(/Consultation request received\./i)).toBeInTheDocument();

    // Reset and simulate BOTH failing -> error banner + Retry button, preserving values
    await user.click(screen.getByRole('button', { name: /Submit Another Inquiry/i }));
    await user.type(screen.getByLabelText(/Full Name/i), 'Vikram Das');
    await user.type(screen.getByLabelText(/Email Address/i), 'vikram@example.com');
    await user.selectOptions(screen.getByLabelText(/Project Type/i), 'Commercial / Office');
    await user.selectOptions(screen.getByLabelText(/Budget Range/i), '₹25 Lakhs+');
    await user.type(screen.getByLabelText(/Project Brief/i), 'Studio office interior in Trivandrum.');

    await user.click(screen.getByRole('button', { name: /Request Free Consultation/i }));
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(/Unable to send your consultation request/i);
    expect(screen.getByLabelText(/Full Name/i)).toHaveValue('Vikram Das');

    // Click Retry -> succeeds on retry
    await user.click(within(alert).getByRole('button', { name: /Retry/i }));
    expect(await screen.findByText(/Consultation request received\./i)).toBeInTheDocument();
    expect(fetchSpy).toHaveBeenCalledTimes(3);
  });

  it('blocks automated spam bots when the hidden honeypot field is filled', async () => {
    const user = userEvent.setup();
    const fetchSpy = vi.spyOn(globalThis, 'fetch');

    const { container } = render(<Contact prefill={null} />);
    const honeypot = container.querySelector('input[name="botcheck"]') as HTMLInputElement;
    expect(honeypot).toBeTruthy();

    await user.type(screen.getByLabelText(/Full Name/i), 'Spam Bot');
    await user.type(screen.getByLabelText(/Email Address/i), 'bot@spam.example');
    await user.selectOptions(screen.getByLabelText(/Project Type/i), 'Residential Interior');
    await user.selectOptions(screen.getByLabelText(/Budget Range/i), 'Under ₹5 Lakhs');
    await user.type(screen.getByLabelText(/Project Brief/i), 'Automated bot submission message.');
    fireEvent.change(honeypot, { target: { value: 'http://spam.example' } });

    await user.click(screen.getByRole('button', { name: /Request Free Consultation/i }));
    expect(await screen.findByText(/Consultation request received\./i)).toBeInTheDocument();
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(lastInsertedPayload).toBeNull();
  });

  it('displays Inquiries tab with new count badge, newest-first order, status toggle, detail modal, and delete confirmation in /admin', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/admin']}>
        <AdminDashboardPage />
      </MemoryRouter>,
    );

    // Badge shows 2 new inquiries before clicking the tab
    const badge = await screen.findByTestId('new-inquiries-badge');
    expect(badge).toHaveTextContent('2');

    await user.click(screen.getByRole('tab', { name: /Inquiries/i }));

    expect(await screen.findByText('Rahul Nair')).toBeInTheDocument();
    expect(screen.getByText('Sneha Varghese')).toBeInTheDocument();

    // Newest inquiry appears first
    const headings = screen.getAllByRole('heading', { level: 3 }).map((el) => el.textContent);
    expect(headings.indexOf('Rahul Nair')).toBeLessThan(headings.indexOf('Sneha Varghese'));

    // Toggle status to Contacted -> badge drops from 2 to 1
    const statusGroup = screen.getByRole('group', { name: /Status for Rahul Nair/i });
    await user.click(within(statusGroup).getByRole('button', { name: 'Contacted' }));
    await waitFor(() => {
      expect(screen.getByTestId('new-inquiries-badge')).toHaveTextContent('1');
    });

    // Open Detail Modal
    await user.click(screen.getByRole('button', { name: /View details for Rahul Nair/i }));
    const detailModal = await screen.findByRole('dialog');
    expect(within(detailModal).getByText('₹12L – ₹25 Lakhs')).toBeInTheDocument();
    expect(
      within(detailModal).getByText(
        /Looking for full 3D design and turnkey execution for a 3BHK flat in Kochi/i,
      ),
    ).toBeInTheDocument();
    await user.click(within(detailModal).getByRole('button', { name: /Close inquiry details/i }));

    // Delete with confirmation -> Sneha (status=new) removed, badge disappears
    await user.click(screen.getByRole('button', { name: /Delete inquiry from Sneha Varghese/i }));
    const confirmModal = await screen.findByRole('dialog', { name: /Delete Inquiry\?/i });
    await user.click(within(confirmModal).getByRole('button', { name: /^Delete$/i }));

    await waitFor(() => {
      expect(screen.queryByText('Sneha Varghese')).not.toBeInTheDocument();
    });
    expect(screen.queryByTestId('new-inquiries-badge')).not.toBeInTheDocument();
  });

  it('logs real Web3Forms/Supabase errors and shows "Form is not configured" in dev only when VITE_WEB3FORMS_KEY is missing', async () => {
    const user = userEvent.setup();
    vi.stubEnv('VITE_WEB3FORMS_KEY', '');
    shouldSupabaseInsertFail = true;
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    const { unmount } = render(<Contact prefill={null} />);

    await user.type(screen.getByLabelText(/Full Name/i), 'Nikhil Thomas');
    await user.type(screen.getByLabelText(/Email Address/i), 'nikhil@example.com');
    await user.selectOptions(screen.getByLabelText(/Project Type/i), 'Residential Interior');
    await user.selectOptions(screen.getByLabelText(/Budget Range/i), '₹5L – ₹12 Lakhs');
    await user.type(screen.getByLabelText(/Project Brief/i), 'Apartment living room 3D design.');

    await user.click(screen.getByRole('button', { name: /Request Free Consultation/i }));

    const devAlert = await screen.findByRole('alert');
    expect(devAlert).toHaveTextContent(/Form is not configured/i);
    expect(devAlert).toHaveTextContent(/VITE_WEB3FORMS_KEY/i);
    expect(errorSpy).toHaveBeenCalledWith(
      '[Contact Form] Web3Forms configuration error:',
      expect.stringContaining('VITE_WEB3FORMS_KEY'),
    );
    expect(errorSpy).toHaveBeenCalledWith(
      '[Contact Form] Supabase insert error:',
      expect.objectContaining({ message: 'Supabase insert failed' }),
    );

    unmount();
    errorSpy.mockClear();

    // Production mode hides internal config details
    vi.stubEnv('DEV', false);
    vi.stubEnv('VITE_WEB3FORMS_KEY', 'bad-key');
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({ success: false, message: 'Invalid access key' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    render(<Contact prefill={null} />);
    await user.type(screen.getByLabelText(/Full Name/i), 'Nikhil Thomas');
    await user.type(screen.getByLabelText(/Email Address/i), 'nikhil@example.com');
    await user.selectOptions(screen.getByLabelText(/Project Type/i), 'Residential Interior');
    await user.selectOptions(screen.getByLabelText(/Budget Range/i), '₹5L – ₹12 Lakhs');
    await user.type(screen.getByLabelText(/Project Brief/i), 'Apartment living room 3D design.');
    await user.click(screen.getByRole('button', { name: /Request Free Consultation/i }));

    const prodAlert = await screen.findByRole('alert');
    expect(prodAlert).toHaveTextContent(/Unable to send your consultation request right now/i);
    expect(prodAlert).not.toHaveTextContent(/VITE_WEB3FORMS_KEY/i);
    expect(errorSpy).toHaveBeenCalledWith(
      '[Contact Form] Web3Forms error response:',
      expect.objectContaining({
        status: 400,
        body: expect.objectContaining({ success: false, message: 'Invalid access key' }),
      }),
    );
  });
});
