import { useCallback, useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  GripVertical,
  MessageSquareQuote,
  Pencil,
  Plus,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import {
  createClientPerspective,
  deleteClientPerspective,
  fetchAllPerspectives,
  reorderClientPerspectives,
  updateClientPerspective,
} from '../../services/cmsApi';
import type { ClientPerspectiveInput, ClientPerspectiveRow } from '../../types/cms';
import { reorderArray } from '../utils/reorder';
import { ConfirmDialog } from './ConfirmDialog';
import { SingleImageUploadField } from './ImageUploadField';
import { StatusBanner, type StatusFeedback } from './StatusBanner';

interface FormState {
  client_name: string;
  client_role_or_location: string;
  quote: string;
  rating: number | null;
  photo_url: string | null;
  published: boolean;
}

type FormErrors = Partial<Record<'client_name' | 'client_role_or_location' | 'quote', string>>;

const INITIAL_FORM: FormState = {
  client_name: '',
  client_role_or_location: '',
  quote: '',
  rating: 5,
  photo_url: null,
  published: true,
};

function validateForm(form: FormState): FormErrors {
  const errors: FormErrors = {};
  if (form.client_name.trim().length < 2) {
    errors.client_name = 'Enter the client name (at least 2 characters).';
  }
  if (form.client_role_or_location.trim().length < 2) {
    errors.client_role_or_location = 'Enter project type or location (e.g. Residential Turnkey · Kochi).';
  }
  if (form.quote.trim().length < 10) {
    errors.quote = 'Enter a testimonial quote (at least 10 characters).';
  }
  return errors;
}

export function PerspectivesManager() {
  const [perspectives, setPerspectives] = useState<ClientPerspectiveRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<StatusFeedback | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<ClientPerspectiveRow | null>(null);
  const [form, setForm] = useState<FormState>(INITIAL_FORM);
  const [errors, setErrors] = useState<FormErrors>({});
  const [saving, setSaving] = useState(false);

  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [reordering, setReordering] = useState(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<ClientPerspectiveRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadPerspectives = useCallback(async () => {
    setLoading(true);
    try {
      const rows = await fetchAllPerspectives();
      setPerspectives(rows);
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to load client perspectives.',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPerspectives();
  }, [loadPerspectives]);

  useEffect(() => {
    if (!modalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) setModalOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [modalOpen, saving]);

  const openAddModal = () => {
    setEditingItem(null);
    setForm(INITIAL_FORM);
    setErrors({});
    setModalOpen(true);
  };

  const openEditModal = (item: ClientPerspectiveRow) => {
    setEditingItem(item);
    setForm({
      client_name: item.client_name,
      client_role_or_location: item.client_role_or_location,
      quote: item.quote,
      rating: item.rating,
      photo_url: item.photo_url,
      published: item.published,
    });
    setErrors({});
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const nextErrors = validateForm(form);
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setSaving(true);
    setFeedback(null);
    try {
      const payload: ClientPerspectiveInput = {
        client_name: form.client_name.trim(),
        client_role_or_location: form.client_role_or_location.trim(),
        quote: form.quote.trim(),
        rating: form.rating,
        photo_url: form.photo_url,
        published: form.published,
        sort_order: editingItem ? editingItem.sort_order : perspectives.length,
      };

      if (editingItem) {
        const updated = await updateClientPerspective(editingItem.id, payload);
        setPerspectives((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
        setFeedback({ type: 'success', message: `Updated perspective from ${updated.client_name}.` });
      } else {
        const created = await createClientPerspective(payload);
        setPerspectives((prev) => [...prev, created]);
        setFeedback({
          type: 'success',
          message: `Added perspective from ${created.client_name}.`,
        });
      }
      setModalOpen(false);
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Unable to save client perspective.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublished = async (item: ClientPerspectiveRow) => {
    setTogglingId(item.id);
    setFeedback(null);
    try {
      const updated = await updateClientPerspective(item.id, { published: !item.published });
      setPerspectives((prev) => prev.map((row) => (row.id === updated.id ? updated : row)));
      setFeedback({
        type: 'success',
        message: updated.published
          ? `Published review from ${updated.client_name}.`
          : `Unpublished review from ${updated.client_name}.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Unable to update published status.',
      });
    } finally {
      setTogglingId(null);
    }
  };

  const applyReorder = async (fromIndex: number, toIndex: number) => {
    const reordered = reorderArray(perspectives, fromIndex, toIndex);
    if (reordered === perspectives) return;

    const previous = perspectives;
    const withSortOrder = reordered.map((item, idx) => ({ ...item, sort_order: idx }));
    setPerspectives(withSortOrder);
    setReordering(true);
    setFeedback(null);

    try {
      await reorderClientPerspectives(reordered);
      setFeedback({ type: 'success', message: 'Testimonials display order saved.' });
    } catch (err) {
      setPerspectives(previous);
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to save testimonials order.',
      });
    } finally {
      setReordering(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setFeedback(null);
    try {
      await deleteClientPerspective(deleteTarget);
      const name = deleteTarget.client_name;
      setPerspectives((prev) => prev.filter((item) => item.id !== deleteTarget.id));
      setDeleteTarget(null);
      setFeedback({ type: 'success', message: `Deleted review from ${name}.` });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to delete client perspective.',
      });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-serif text-2xl font-medium text-[#1F1F1F]">Client Perspectives</h2>
          <p className="mt-1 text-sm text-[#5C5852]">
            Curate verified homeowner and commercial client quotes displayed in the testimonial carousel.
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-full bg-[#1F1F1F] px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#FAF7F2] transition-colors hover:bg-[#33312E]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Perspective
        </button>
      </div>

      <StatusBanner feedback={feedback} onDismiss={() => setFeedback(null)} />

      {loading ? (
        <div className="space-y-3" aria-label="Loading client perspectives">
          {[0, 1, 2].map((n) => (
            <div
              key={n}
              className="flex animate-pulse items-center gap-4 rounded-2xl border border-[#E4DDD0] bg-white p-4"
            >
              <div className="h-12 w-12 shrink-0 rounded-full bg-[#EAE2D3]" />
              <div className="flex-1 space-y-2">
                <div className="h-4 w-40 rounded bg-[#EAE2D3]" />
                <div className="h-3 w-full max-w-md rounded bg-[#F2ECE1]" />
              </div>
            </div>
          ))}
        </div>
      ) : perspectives.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#D9D0C1] bg-white px-6 py-12 text-center">
          <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#F2ECE1] text-[#8D6D3B]">
            <MessageSquareQuote className="h-6 w-6" aria-hidden="true" />
          </span>
          <h3 className="mt-4 font-serif text-xl font-medium text-[#1F1F1F]">
            No client perspectives in Supabase yet
          </h3>
          <p className="mx-auto mt-2 max-w-md text-sm text-[#5C5852]">
            While this table is empty, the public site displays placeholder testimonials. Add real
            client feedback here whenever ready.
          </p>
          <button
            type="button"
            onClick={openAddModal}
            className="mt-6 inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#1F1F1F] px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#FAF7F2] hover:bg-[#33312E]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add First Perspective
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {perspectives.map((item, idx) => (
            <div
              key={item.id}
              draggable={!reordering}
              onDragStart={() => setDragIndex(idx)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                if (dragIndex !== null && dragIndex !== idx) {
                  void applyReorder(dragIndex, idx);
                }
                setDragIndex(null);
              }}
              onDragEnd={() => setDragIndex(null)}
              className={`flex flex-col gap-4 rounded-2xl border bg-white p-4 transition-all sm:flex-row sm:items-center sm:justify-between ${
                dragIndex === idx ? 'border-[#B08D57] opacity-60' : 'border-[#E4DDD0]'
              }`}
            >
              <div className="flex min-w-0 items-start gap-3.5 sm:items-center sm:gap-4">
                <div
                  className="hidden cursor-grab text-[#9E978B] active:cursor-grabbing sm:block"
                  title="Drag to reorder"
                  aria-hidden="true"
                >
                  <GripVertical className="h-5 w-5" />
                </div>

                {item.photo_url ? (
                  <img
                    src={item.photo_url}
                    alt={item.client_name}
                    loading="lazy"
                    className="h-12 w-12 shrink-0 rounded-full border border-[#E4DDD0] object-cover"
                  />
                ) : (
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#F2ECE1] font-serif text-lg font-medium text-[#8D6D3B]">
                    {item.client_name.trim().charAt(0).toUpperCase() || 'A'}
                  </div>
                )}

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-serif text-lg font-medium text-[#1F1F1F]">
                      {item.client_name}
                    </h3>
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.12em] ${
                        item.published
                          ? 'bg-[#8A9A86]/18 text-[#3D4B3A]'
                          : 'bg-[#EAE2D3] text-[#5C5852]'
                      }`}
                    >
                      {item.published ? 'Published' : 'Hidden'}
                    </span>
                    {item.rating !== null && (
                      <span className="inline-flex items-center gap-0.5 text-xs font-medium text-[#B08D57]">
                        <Star className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                        <span>{item.rating}/5</span>
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs font-medium text-[#8D6D3B]">
                    {item.client_role_or_location}
                  </p>
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#4A4742]">
                    “{item.quote}”
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[#F2ECE1] pt-3 sm:border-t-0 sm:pt-0">
                <div
                  className="flex items-center gap-1"
                  role="group"
                  aria-label={`Reorder ${item.client_name}`}
                >
                  <button
                    type="button"
                    disabled={idx === 0 || reordering}
                    onClick={() => void applyReorder(idx, idx - 1)}
                    aria-label={`Move ${item.client_name} up`}
                    className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[#D9D0C1] bg-white text-[#1F1F1F] transition-colors hover:border-[#B08D57] disabled:cursor-not-allowed disabled:opacity-35"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === perspectives.length - 1 || reordering}
                    onClick={() => void applyReorder(idx, idx + 1)}
                    aria-label={`Move ${item.client_name} down`}
                    className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[#D9D0C1] bg-white text-[#1F1F1F] transition-colors hover:border-[#B08D57] disabled:cursor-not-allowed disabled:opacity-35"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                </div>

                <button
                  type="button"
                  disabled={togglingId === item.id}
                  onClick={() => void handleTogglePublished(item)}
                  aria-label={
                    item.published ? `Hide ${item.client_name}` : `Publish ${item.client_name}`
                  }
                  className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-[#D9D0C1] bg-white px-3 text-xs font-medium text-[#1F1F1F] transition-colors hover:border-[#B08D57] disabled:opacity-50"
                >
                  {item.published ? (
                    <>
                      <EyeOff className="h-3.5 w-3.5 text-[#5C5852]" aria-hidden="true" />
                      <span>Hide</span>
                    </>
                  ) : (
                    <>
                      <Eye className="h-3.5 w-3.5 text-[#4A5A46]" aria-hidden="true" />
                      <span>Publish</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => openEditModal(item)}
                  aria-label={`Edit ${item.client_name}`}
                  className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-[#D9D0C1] bg-white px-3 text-xs font-medium text-[#1F1F1F] transition-colors hover:border-[#B08D57]"
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Edit</span>
                </button>

                <button
                  type="button"
                  onClick={() => setDeleteTarget(item)}
                  aria-label={`Delete ${item.client_name}`}
                  className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-3 text-xs font-medium text-red-700 transition-colors hover:bg-red-100"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Delete</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="perspective-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#181715]/60 p-4 backdrop-blur-xs"
          onClick={() => {
            if (!saving) setModalOpen(false);
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-[#E4DDD0] bg-[#FAF7F2] p-6 text-[#1F1F1F] shadow-2xl sm:p-8"
          >
            <div className="flex items-center justify-between gap-4 border-b border-[#E4DDD0] pb-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#8D6D3B]">
                  Client Perspectives
                </p>
                <h2 id="perspective-modal-title" className="mt-1 font-serif text-2xl font-medium">
                  {editingItem ? 'Edit Client Perspective' : 'Add Client Perspective'}
                </h2>
              </div>
              <button
                type="button"
                disabled={saving}
                onClick={() => setModalOpen(false)}
                aria-label="Close modal"
                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#D9D0C1] bg-white text-[#1F1F1F] hover:bg-[#F2ECE1]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={(e) => void handleSubmit(e)} noValidate className="mt-6 space-y-5">
              <div>
                <label
                  htmlFor="cp-name"
                  className="block text-xs font-semibold uppercase tracking-[0.16em] text-[#5C5852]"
                >
                  Client Name <span className="text-red-700">*</span>
                </label>
                <input
                  id="cp-name"
                  type="text"
                  value={form.client_name}
                  onChange={(e) => {
                    setForm((prev) => ({ ...prev, client_name: e.target.value }));
                    if (errors.client_name) setErrors((prev) => ({ ...prev, client_name: undefined }));
                  }}
                  placeholder="e.g. Ananya & Vivek Menon"
                  aria-invalid={Boolean(errors.client_name)}
                  className="mt-1.5 w-full rounded-xl border border-[#D9D0C1] bg-white px-4 py-2.5 text-sm text-[#1F1F1F] placeholder:text-[#9E978B] focus:border-[#B08D57] focus:outline-none"
                />
                {errors.client_name && (
                  <p className="mt-1 text-xs text-red-700">{errors.client_name}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="cp-role-location"
                  className="block text-xs font-semibold uppercase tracking-[0.16em] text-[#5C5852]"
                >
                  Project Type or Location <span className="text-red-700">*</span>
                </label>
                <input
                  id="cp-role-location"
                  type="text"
                  value={form.client_role_or_location}
                  onChange={(e) => {
                    setForm((prev) => ({ ...prev, client_role_or_location: e.target.value }));
                    if (errors.client_role_or_location) {
                      setErrors((prev) => ({ ...prev, client_role_or_location: undefined }));
                    }
                  }}
                  placeholder="e.g. 3,400 sq.ft Residential Turnkey · Kochi"
                  aria-invalid={Boolean(errors.client_role_or_location)}
                  className="mt-1.5 w-full rounded-xl border border-[#D9D0C1] bg-white px-4 py-2.5 text-sm text-[#1F1F1F] placeholder:text-[#9E978B] focus:border-[#B08D57] focus:outline-none"
                />
                {errors.client_role_or_location && (
                  <p className="mt-1 text-xs text-red-700">{errors.client_role_or_location}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="cp-quote"
                  className="block text-xs font-semibold uppercase tracking-[0.16em] text-[#5C5852]"
                >
                  Client Quote <span className="text-red-700">*</span>
                </label>
                <textarea
                  id="cp-quote"
                  rows={4}
                  value={form.quote}
                  onChange={(e) => {
                    setForm((prev) => ({ ...prev, quote: e.target.value }));
                    if (errors.quote) setErrors((prev) => ({ ...prev, quote: undefined }));
                  }}
                  placeholder="Share the client's experience working with Arka 3D Design..."
                  aria-invalid={Boolean(errors.quote)}
                  className="mt-1.5 w-full rounded-xl border border-[#D9D0C1] bg-white px-4 py-2.5 text-sm text-[#1F1F1F] placeholder:text-[#9E978B] focus:border-[#B08D57] focus:outline-none"
                />
                {errors.quote && <p className="mt-1 text-xs text-red-700">{errors.quote}</p>}
              </div>

              <div>
                <span className="block text-xs font-semibold uppercase tracking-[0.16em] text-[#5C5852]">
                  Rating (Optional)
                </span>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  {[1, 2, 3, 4, 5].map((value) => {
                    const active = form.rating !== null && value <= form.rating;
                    return (
                      <button
                        key={value}
                        type="button"
                        onClick={() => setForm((prev) => ({ ...prev, rating: value }))}
                        aria-label={`Set rating to ${value} star${value > 1 ? 's' : ''}`}
                        className={`inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border transition-colors ${
                          active
                            ? 'border-[#B08D57] bg-[#F2ECE1] text-[#B08D57]'
                            : 'border-[#D9D0C1] bg-white text-[#9E978B] hover:border-[#B08D57]'
                        }`}
                      >
                        <Star className={`h-4 w-4 ${active ? 'fill-current' : ''}`} />
                      </button>
                    );
                  })}
                  {form.rating !== null && (
                    <button
                      type="button"
                      onClick={() => setForm((prev) => ({ ...prev, rating: null }))}
                      className="ml-1 cursor-pointer text-xs font-medium text-[#5C5852] underline hover:text-[#1F1F1F]"
                    >
                      Clear rating
                    </button>
                  )}
                </div>
              </div>

              <SingleImageUploadField
                label="Client Photo (Optional)"
                folder="perspectives"
                value={form.photo_url}
                onChange={(url) => setForm((prev) => ({ ...prev, photo_url: url }))}
              />

              <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-[#E4DDD0] bg-white px-4 py-3">
                <input
                  type="checkbox"
                  checked={form.published}
                  onChange={(e) => setForm((prev) => ({ ...prev, published: e.target.checked }))}
                  className="h-4 w-4 accent-[#1F1F1F]"
                />
                <span>
                  <span className="block text-sm font-medium text-[#1F1F1F]">
                    Published on public site
                  </span>
                  <span className="block text-xs text-[#5C5852]">
                    Uncheck to keep hidden as a draft.
                  </span>
                </span>
              </label>

              <div className="flex flex-wrap justify-end gap-3 border-t border-[#E4DDD0] pt-5">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setModalOpen(false)}
                  className="cursor-pointer rounded-full border border-[#D9D0C1] bg-white px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#1F1F1F] hover:bg-[#F2ECE1] disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#1F1F1F] px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#FAF7F2] transition-colors hover:bg-[#33312E] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving && (
                    <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                  )}
                  {saving ? 'Saving...' : editingItem ? 'Save Changes' : 'Create Perspective'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Client Perspective?"
        message={
          deleteTarget
            ? `Are you sure you want to permanently delete the review from "${deleteTarget.client_name}"?`
            : ''
        }
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void handleConfirmDelete()}
      />
    </div>
  );
}
