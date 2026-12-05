import { useCallback, useEffect, useState } from 'react';
import {
  Eye,
  Inbox,
  Mail,
  Phone,
  RefreshCw,
  Trash2,
  X,
} from 'lucide-react';
import {
  deleteInquiry,
  fetchAllInquiries,
  updateInquiryStatus,
} from '../../services/inquiriesApi';
import {
  INQUIRY_STATUSES,
  type InquiryRow,
  type InquiryStatus,
} from '../../types/cms';
import { ConfirmDialog } from './ConfirmDialog';
import { StatusBanner, type StatusFeedback } from './StatusBanner';

const STATUS_META: Record<
  InquiryStatus,
  { label: string; badgeClass: string; activeButtonClass: string }
> = {
  new: {
    label: 'New',
    badgeClass: 'bg-[#B08D57]/20 text-[#7A5D2E]',
    activeButtonClass: 'bg-[#B08D57] text-white border-[#B08D57]',
  },
  contacted: {
    label: 'Contacted',
    badgeClass: 'bg-[#8A9A86]/20 text-[#3D4B3A]',
    activeButtonClass: 'bg-[#4A5A46] text-white border-[#4A5A46]',
  },
  closed: {
    label: 'Closed',
    badgeClass: 'bg-[#EAE2D3] text-[#5C5852]',
    activeButtonClass: 'bg-[#1F1F1F] text-[#FAF7F2] border-[#1F1F1F]',
  },
};

function formatInquiryDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

interface InquiriesManagerProps {
  onNewCountChange?: (count: number) => void;
}

export function InquiriesManager({ onNewCountChange }: InquiriesManagerProps) {
  const [inquiries, setInquiries] = useState<InquiryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [feedback, setFeedback] = useState<StatusFeedback | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [selectedInquiry, setSelectedInquiry] = useState<InquiryRow | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<InquiryRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadInquiries = useCallback(async (isManualRefresh = false) => {
    if (isManualRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setFeedback(null);
    try {
      const rows = await fetchAllInquiries();
      setInquiries(rows);
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to load inquiries.',
      });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadInquiries(false);
  }, [loadInquiries]);

  useEffect(() => {
    if (loading) return;
    onNewCountChange?.(inquiries.filter((row) => row.status === 'new').length);
  }, [inquiries, loading, onNewCountChange]);

  useEffect(() => {
    if (!selectedInquiry) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedInquiry(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedInquiry]);

  const handleStatusChange = async (item: InquiryRow, nextStatus: InquiryStatus) => {
    if (item.status === nextStatus || updatingId === item.id) return;
    setUpdatingId(item.id);
    setFeedback(null);
    try {
      const updated = await updateInquiryStatus(item.id, nextStatus);
      setInquiries((prev) => prev.map((row) => (row.id === updated.id ? updated : row)));
      setSelectedInquiry((prev) => (prev?.id === updated.id ? updated : prev));
      setFeedback({
        type: 'success',
        message: `Marked inquiry from "${updated.name}" as ${STATUS_META[updated.status].label}.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to update inquiry status.',
      });
    } finally {
      setUpdatingId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setFeedback(null);
    try {
      await deleteInquiry(deleteTarget.id);
      const deletedName = deleteTarget.name;
      const deletedId = deleteTarget.id;
      setInquiries((prev) => prev.filter((row) => row.id !== deletedId));
      if (selectedInquiry?.id === deletedId) {
        setSelectedInquiry(null);
      }
      setDeleteTarget(null);
      setFeedback({ type: 'success', message: `Deleted inquiry from "${deletedName}".` });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to delete inquiry.',
      });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-serif text-2xl font-medium text-[#1F1F1F]">Consultation Inquiries</h2>
          <p className="mt-1 text-sm text-[#5C5852]">
            Review consultation requests submitted on your website, newest first.
          </p>
        </div>

        <button
          type="button"
          disabled={loading || refreshing}
          onClick={() => void loadInquiries(true)}
          className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-full border border-[#D9D0C1] bg-white px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#1F1F1F] transition-colors hover:border-[#B08D57] disabled:cursor-not-allowed disabled:opacity-55"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          <span>{refreshing ? 'Refreshing...' : 'Refresh'}</span>
        </button>
      </div>

      <StatusBanner feedback={feedback} onDismiss={() => setFeedback(null)} />

      {loading ? (
        <div className="space-y-3" aria-label="Loading inquiries">
          {[0, 1, 2].map((n) => (
            <div
              key={n}
              className="flex animate-pulse flex-col gap-3 rounded-2xl border border-[#E4DDD0] bg-white p-5"
            >
              <div className="h-4 w-48 rounded bg-[#EAE2D3]" />
              <div className="h-3 w-72 rounded bg-[#F2ECE1]" />
            </div>
          ))}
        </div>
      ) : inquiries.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#D9D0C1] bg-white px-6 py-12 text-center">
          <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#F2ECE1] text-[#8D6D3B]">
            <Inbox className="h-6 w-6" aria-hidden="true" />
          </span>
          <h3 className="mt-4 font-serif text-xl font-medium text-[#1F1F1F]">
            No consultation inquiries yet
          </h3>
          <p className="mx-auto mt-2 max-w-md text-sm text-[#5C5852]">
            When visitors submit the Book a Consultation form on your website, their details appear
            here automatically.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {inquiries.map((item) => {
            const statusMeta = STATUS_META[item.status] ?? STATUS_META.new;
            const isUpdating = updatingId === item.id;
            return (
              <div
                key={item.id}
                className="flex flex-col gap-4 rounded-2xl border border-[#E4DDD0] bg-white p-5 transition-colors hover:border-[#D9D0C1] lg:flex-row lg:items-center lg:justify-between"
              >
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h3 className="font-serif text-lg font-medium text-[#1F1F1F]">{item.name}</h3>
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.12em] ${statusMeta.badgeClass}`}
                    >
                      {statusMeta.label}
                    </span>
                    <span className="text-xs text-[#6B665E]">
                      {formatInquiryDate(item.created_at)}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#5C5852]">
                    {item.project_type && (
                      <span className="font-medium text-[#8D6D3B]">{item.project_type}</span>
                    )}
                    {item.phone && (
                      <a
                        href={`tel:${item.phone}`}
                        className="inline-flex items-center gap-1 hover:text-[#1F1F1F] hover:underline"
                      >
                        <Phone className="h-3 w-3 text-[#8D6D3B]" aria-hidden="true" />
                        <span>{item.phone}</span>
                      </a>
                    )}
                    {item.email && (
                      <a
                        href={`mailto:${item.email}`}
                        className="inline-flex items-center gap-1 break-all hover:text-[#1F1F1F] hover:underline"
                      >
                        <Mail className="h-3 w-3 text-[#8D6D3B]" aria-hidden="true" />
                        <span>{item.email}</span>
                      </a>
                    )}
                  </div>

                  {item.message && (
                    <p className="line-clamp-2 text-xs leading-relaxed text-[#4A4742]">
                      {item.message}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[#F2ECE1] pt-3 lg:border-t-0 lg:pt-0">
                  <div
                    role="group"
                    aria-label={`Status for ${item.name}`}
                    className="inline-flex rounded-full border border-[#D9D0C1] bg-[#FAF7F2] p-0.5"
                  >
                    {INQUIRY_STATUSES.map((statusOption) => {
                      const active = item.status === statusOption;
                      const optionMeta = STATUS_META[statusOption];
                      return (
                        <button
                          key={statusOption}
                          type="button"
                          disabled={isUpdating}
                          aria-pressed={active}
                          onClick={() => void handleStatusChange(item, statusOption)}
                          className={`cursor-pointer rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.08em] transition-colors disabled:cursor-not-allowed disabled:opacity-55 ${
                            active
                              ? optionMeta.activeButtonClass
                              : 'text-[#5C5852] hover:text-[#1F1F1F]'
                          }`}
                        >
                          {optionMeta.label}
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedInquiry(item)}
                    aria-label={`View details for ${item.name}`}
                    className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-[#D9D0C1] bg-white px-3 text-xs font-medium text-[#1F1F1F] transition-colors hover:border-[#B08D57]"
                  >
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Details</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setDeleteTarget(item)}
                    aria-label={`Delete inquiry from ${item.name}`}
                    className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-3 text-xs font-medium text-red-700 transition-colors hover:bg-red-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Inquiry Detail Modal */}
      {selectedInquiry && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="inquiry-detail-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#181715]/60 p-4 backdrop-blur-xs"
          onClick={() => setSelectedInquiry(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-[#E4DDD0] bg-[#FAF7F2] p-6 text-[#1F1F1F] shadow-2xl sm:p-8"
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#E4DDD0] pb-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#8D6D3B]">
                  Consultation Inquiry
                </p>
                <h2 id="inquiry-detail-title" className="mt-1 font-serif text-2xl font-medium">
                  {selectedInquiry.name}
                </h2>
                <p className="mt-1 text-xs text-[#5C5852]">
                  Received {formatInquiryDate(selectedInquiry.created_at)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedInquiry(null)}
                aria-label="Close inquiry details"
                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#D9D0C1] bg-white text-[#1F1F1F] hover:bg-[#F2ECE1]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 space-y-4">
              <div className="grid gap-3 rounded-2xl border border-[#E4DDD0] bg-white p-4 sm:grid-cols-2">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#6B665E]">
                    Phone / WhatsApp
                  </p>
                  <p className="mt-1 text-sm font-medium text-[#1F1F1F]">
                    {selectedInquiry.phone ? (
                      <a href={`tel:${selectedInquiry.phone}`} className="hover:underline">
                        {selectedInquiry.phone}
                      </a>
                    ) : (
                      '—'
                    )}
                  </p>
                </div>

                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#6B665E]">
                    Email Address
                  </p>
                  <p className="mt-1 break-all text-sm font-medium text-[#1F1F1F]">
                    {selectedInquiry.email ? (
                      <a href={`mailto:${selectedInquiry.email}`} className="hover:underline">
                        {selectedInquiry.email}
                      </a>
                    ) : (
                      '—'
                    )}
                  </p>
                </div>

                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#6B665E]">
                    Project Type
                  </p>
                  <p className="mt-1 text-sm font-medium text-[#1F1F1F]">
                    {selectedInquiry.project_type || '—'}
                  </p>
                </div>

                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#6B665E]">
                    Budget Range
                  </p>
                  <p className="mt-1 text-sm font-medium text-[#1F1F1F]">
                    {selectedInquiry.budget || '—'}
                  </p>
                </div>
              </div>

              <div className="rounded-2xl border border-[#E4DDD0] bg-white p-4">
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#6B665E]">
                  Project Brief &amp; Message
                </p>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-[#1F1F1F]">
                  {selectedInquiry.message || 'No additional message provided.'}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E4DDD0] bg-white p-4">
                <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[#5C5852]">
                  Inquiry Status
                </span>
                <div
                  role="group"
                  aria-label="Update inquiry status"
                  className="inline-flex rounded-full border border-[#D9D0C1] bg-[#FAF7F2] p-0.5"
                >
                  {INQUIRY_STATUSES.map((statusOption) => {
                    const active = selectedInquiry.status === statusOption;
                    const optionMeta = STATUS_META[statusOption];
                    return (
                      <button
                        key={statusOption}
                        type="button"
                        disabled={updatingId === selectedInquiry.id}
                        aria-pressed={active}
                        onClick={() => void handleStatusChange(selectedInquiry, statusOption)}
                        className={`cursor-pointer rounded-full px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] transition-colors disabled:cursor-not-allowed disabled:opacity-55 ${
                          active
                            ? optionMeta.activeButtonClass
                            : 'text-[#5C5852] hover:text-[#1F1F1F]'
                        }`}
                      >
                        {optionMeta.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#E4DDD0] pt-5">
              <button
                type="button"
                onClick={() => setDeleteTarget(selectedInquiry)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-red-700 transition-colors hover:bg-red-100"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Delete Inquiry</span>
              </button>

              <button
                type="button"
                onClick={() => setSelectedInquiry(null)}
                className="cursor-pointer rounded-full bg-[#1F1F1F] px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#FAF7F2] hover:bg-[#33312E]"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Inquiry?"
        message={
          deleteTarget
            ? `Are you sure you want to permanently delete the consultation inquiry from "${deleteTarget.name}"?`
            : ''
        }
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void handleConfirmDelete()}
      />
    </div>
  );
}
