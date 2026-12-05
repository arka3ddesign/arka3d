import { isSupabaseConfigured, requireSupabase, supabase } from '../lib/supabase';
import type { InquiryRow, InquiryStatus, InquirySubmissionInput } from '../types/cms';

const WEB3FORMS_ENDPOINT = 'https://api.web3forms.com/submit';

export class InquiryConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InquiryConfigError';
  }
}

export interface InquirySubmissionResult {
  deliveredViaEmail: boolean;
  savedToDatabase: boolean;
  blockedAsBot: boolean;
}

export async function sendInquiryViaWeb3Forms(input: InquirySubmissionInput): Promise<void> {
  const accessKey = import.meta.env.VITE_WEB3FORMS_KEY?.trim() ?? '';
  if (!accessKey || accessKey.includes('your-web3forms')) {
    const configMsg = 'VITE_WEB3FORMS_KEY is missing in .env.';
    console.error('[Contact Form] Web3Forms configuration error:', configMsg);
    throw new InquiryConfigError(configMsg);
  }

  const trimmedName = input.name.trim();
  const trimmedPhone = input.phone.trim();
  const trimmedEmail = input.email.trim();

  const requestBody: Record<string, string> = {
    access_key: accessKey,
    subject: `New consultation request from ${trimmedName} - ARKA 3D DESIGN`,
    from_name: 'ARKA 3D DESIGN Website',
    name: trimmedName,
    project_type: input.projectType.trim(),
    budget_range: input.budgetRange.trim(),
    message: input.message.trim(),
    botcheck: input.botcheck ?? '',
  };

  if (trimmedPhone) {
    requestBody.phone = trimmedPhone;
  }
  if (trimmedEmail) {
    requestBody.email = trimmedEmail;
  }

  let response: Response;
  try {
    response = await fetch(WEB3FORMS_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(requestBody),
    });
  } catch (networkError) {
    console.error('[Contact Form] Web3Forms network request failed:', networkError);
    throw networkError instanceof Error
      ? networkError
      : new Error('Network error while contacting Web3Forms.');
  }

  const rawText = await response.text();
  let payload: { success?: boolean; message?: string } | null = null;
  if (rawText) {
    try {
      payload = JSON.parse(rawText) as { success?: boolean; message?: string };
    } catch {
      payload = null;
    }
  }

  if (!response.ok || !payload?.success) {
    console.error('[Contact Form] Web3Forms error response:', {
      status: response.status,
      statusText: response.statusText,
      body: payload ?? rawText,
    });
    throw new Error(payload?.message || `Web3Forms error (${response.status}).`);
  }
}

export async function saveInquiryToSupabase(input: InquirySubmissionInput): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.from('inquiries').insert({
    name: input.name.trim(),
    phone: input.phone.trim(),
    email: input.email.trim(),
    project_type: input.projectType.trim(),
    budget: input.budgetRange.trim(),
    message: input.message.trim(),
    status: 'new',
  });

  if (error) {
    console.error('[Contact Form] Supabase insert error:', {
      code: error.code,
      message: error.message,
      details: error.details,
      hint: error.hint,
    });
    throw new Error(error.message);
  }
}

/**
 * Dispatches consultation inquiries to both Web3Forms and Supabase in parallel so
 * neither channel blocks the other. Throws only if both channels fail.
 */
export async function submitConsultationInquiry(
  input: InquirySubmissionInput,
): Promise<InquirySubmissionResult> {
  if (input.botcheck && input.botcheck.trim().length > 0) {
    return {
      deliveredViaEmail: false,
      savedToDatabase: false,
      blockedAsBot: true,
    };
  }

  const [emailResult, dbResult] = await Promise.allSettled([
    sendInquiryViaWeb3Forms(input),
    saveInquiryToSupabase(input),
  ]);

  const deliveredViaEmail = emailResult.status === 'fulfilled';
  const savedToDatabase = dbResult.status === 'fulfilled';

  if (emailResult.status === 'rejected') {
    console.error('[Contact Form] Web3Forms submission failed:', emailResult.reason);
  }
  if (dbResult.status === 'rejected') {
    console.error('[Contact Form] Supabase inquiry save failed:', dbResult.reason);
  }

  if (!deliveredViaEmail && !savedToDatabase) {
    const emailReason = emailResult.status === 'rejected' ? emailResult.reason : null;
    const dbReason = dbResult.status === 'rejected' ? dbResult.reason : null;
    const isDev = import.meta.env.DEV;

    if (isDev && emailReason instanceof InquiryConfigError) {
      const dbMessage = dbReason instanceof Error ? dbReason.message : 'Supabase insert failed';
      throw new Error(
        `Form is not configured: VITE_WEB3FORMS_KEY is missing in .env (and Supabase returned: ${dbMessage}). Add VITE_WEB3FORMS_KEY to .env, run supabase-inquiries.sql in Supabase, and restart the dev server.`,
      );
    }

    if (isDev) {
      const emailMessage = emailReason instanceof Error ? emailReason.message : 'Email failed';
      const dbMessage = dbReason instanceof Error ? dbReason.message : 'Supabase insert failed';
      throw new Error(
        `Unable to send your consultation request (${emailMessage}; ${dbMessage}).`,
      );
    }

    throw new Error(
      'Unable to send your consultation request right now. Please check your connection and try again.',
    );
  }

  return {
    deliveredViaEmail,
    savedToDatabase,
    blockedAsBot: false,
  };
}

export async function fetchAllInquiries(): Promise<InquiryRow[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('inquiries')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(error.message);
  }
  return (data ?? []) as InquiryRow[];
}

export async function fetchNewInquiriesCount(): Promise<number> {
  if (!isSupabaseConfigured || !supabase) return 0;
  try {
    const { count, error } = await supabase
      .from('inquiries')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'new');

    if (error) return 0;
    return typeof count === 'number' ? count : 0;
  } catch {
    return 0;
  }
}

export async function updateInquiryStatus(id: string, status: InquiryStatus): Promise<InquiryRow> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('inquiries')
    .update({ status })
    .eq('id', id)
    .select()
    .single();

  if (error) {
    throw new Error(error.message);
  }
  return data as InquiryRow;
}

export async function deleteInquiry(id: string): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.from('inquiries').delete().eq('id', id);

  if (error) {
    throw new Error(error.message);
  }
}
