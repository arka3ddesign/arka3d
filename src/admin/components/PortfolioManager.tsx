import { useCallback, useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  GripVertical,
  Image as ImageIcon,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  createPortfolioProject,
  deletePortfolioProject,
  fetchAllPortfolioProjects,
  reorderPortfolioProjects,
  updatePortfolioProject,
} from '../../services/cmsApi';
import {
  CMS_PORTFOLIO_CATEGORIES,
  type CmsPortfolioCategory,
} from '../../data/siteConfig';
import type {
  PortfolioProjectInput,
  PortfolioProjectRow,
} from '../../types/cms';
import { reorderArray } from '../utils/reorder';
import { ConfirmDialog } from './ConfirmDialog';
import { MultiImageUploadField, SingleImageUploadField } from './ImageUploadField';
import { StatusBanner, type StatusFeedback } from './StatusBanner';

interface FormState {
  title: string;
  category: CmsPortfolioCategory;
  description: string;
  location: string;
  year: string;
  cover_image_url: string;
  gallery_image_urls: string[];
  featured: boolean;
}

type FormErrors = Partial<Record<'title' | 'category' | 'description' | 'year' | 'cover_image_url', string>>;

const INITIAL_FORM: FormState = {
  title: '',
  category: 'Living Room',
  description: '',
  location: '',
  year: String(new Date().getFullYear()),
  cover_image_url: '',
  gallery_image_urls: [],
  featured: true,
};

function validateForm(form: FormState): FormErrors {
  const errors: FormErrors = {};
  if (form.title.trim().length < 2) {
    errors.title = 'Enter a project title (at least 2 characters).';
  }
  if (!CMS_PORTFOLIO_CATEGORIES.includes(form.category)) {
    errors.category = 'Choose a valid category.';
  }
  if (form.description.trim().length < 10) {
    errors.description = 'Enter a brief project description (at least 10 characters).';
  }
  const trimmedYear = form.year.trim();
  if (trimmedYear && !/^(19|20)\d{2}$/.test(trimmedYear)) {
    errors.year = 'Enter a 4-digit year (e.g. 2026).';
  }
  if (!form.cover_image_url.trim()) {
    errors.cover_image_url = 'Upload a cover image for this project.';
  }
  return errors;
}

export function PortfolioManager() {
  const [projects, setProjects] = useState<PortfolioProjectRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<StatusFeedback | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<PortfolioProjectRow | null>(null);
  const [form, setForm] = useState<FormState>(INITIAL_FORM);
  const [errors, setErrors] = useState<FormErrors>({});
  const [saving, setSaving] = useState(false);

  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [reordering, setReordering] = useState(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<PortfolioProjectRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadProjects = useCallback(async () => {
    setLoading(true);
    try {
      const rows = await fetchAllPortfolioProjects();
      setProjects(rows);
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to load portfolio projects.',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProjects();
  }, [loadProjects]);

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

  const openEditModal = (item: PortfolioProjectRow) => {
    setEditingItem(item);
    setForm({
      title: item.title,
      category: item.category,
      description: item.description,
      location: item.location,
      year: item.year,
      cover_image_url: item.cover_image_url,
      gallery_image_urls: item.gallery_image_urls ?? [],
      featured: item.featured,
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
      const payload: PortfolioProjectInput = {
        title: form.title.trim(),
        category: form.category,
        description: form.description.trim(),
        location: form.location.trim(),
        year: form.year.trim(),
        cover_image_url: form.cover_image_url.trim(),
        gallery_image_urls: form.gallery_image_urls,
        featured: form.featured,
        sort_order: editingItem ? editingItem.sort_order : projects.length,
      };

      if (editingItem) {
        const updated = await updatePortfolioProject(editingItem.id, payload);
        setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
        setFeedback({ type: 'success', message: `Updated "${updated.title}".` });
      } else {
        const created = await createPortfolioProject(payload);
        setProjects((prev) => [...prev, created]);
        setFeedback({ type: 'success', message: `Added "${created.title}" to Selected Portfolio.` });
      }
      setModalOpen(false);
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Unable to save project.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleToggleFeatured = async (item: PortfolioProjectRow) => {
    setTogglingId(item.id);
    setFeedback(null);
    try {
      const updated = await updatePortfolioProject(item.id, { featured: !item.featured });
      setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      setFeedback({
        type: 'success',
        message: updated.featured
          ? `"${updated.title}" is now visible on the public site.`
          : `"${updated.title}" is now hidden from the public site.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Unable to update visibility.',
      });
    } finally {
      setTogglingId(null);
    }
  };

  const applyReorder = async (fromIndex: number, toIndex: number) => {
    const reordered = reorderArray(projects, fromIndex, toIndex);
    if (reordered === projects) return;

    const previous = projects;
    const withSortOrder = reordered.map((item, idx) => ({ ...item, sort_order: idx }));
    setProjects(withSortOrder);
    setReordering(true);
    setFeedback(null);

    try {
      await reorderPortfolioProjects(reordered);
      setFeedback({ type: 'success', message: 'Portfolio display order saved.' });
    } catch (err) {
      setProjects(previous);
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to save portfolio order.',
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
      await deletePortfolioProject(deleteTarget);
      const deletedTitle = deleteTarget.title;
      setProjects((prev) => prev.filter((p) => p.id !== deleteTarget.id));
      setDeleteTarget(null);
      setFeedback({ type: 'success', message: `Deleted "${deletedTitle}".` });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to delete project.',
      });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-serif text-2xl font-medium text-[#1F1F1F]">Selected Portfolio</h2>
          <p className="mt-1 text-sm text-[#5C5852]">
            Add and manage featured projects displayed alongside your built-in studio portfolio catalog.
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-full bg-[#1F1F1F] px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#FAF7F2] transition-colors hover:bg-[#33312E]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Project
        </button>
      </div>

      <StatusBanner feedback={feedback} onDismiss={() => setFeedback(null)} />

      {loading ? (
        <div className="space-y-3" aria-label="Loading portfolio projects">
          {[0, 1, 2].map((n) => (
            <div
              key={n}
              className="flex animate-pulse items-center gap-4 rounded-2xl border border-[#E4DDD0] bg-white p-4"
            >
              <div className="h-16 w-24 shrink-0 rounded-xl bg-[#EAE2D3]" />
              <div className="flex-1 space-y-2">
                <div className="h-4 w-48 rounded bg-[#EAE2D3]" />
                <div className="h-3 w-32 rounded bg-[#F2ECE1]" />
              </div>
            </div>
          ))}
        </div>
      ) : projects.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#D9D0C1] bg-white px-6 py-12 text-center">
          <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#F2ECE1] text-[#8D6D3B]">
            <ImageIcon className="h-6 w-6" aria-hidden="true" />
          </span>
          <h3 className="mt-4 font-serif text-xl font-medium text-[#1F1F1F]">
            No portfolio projects in Supabase yet
          </h3>
          <p className="mx-auto mt-2 max-w-md text-sm text-[#5C5852]">
            While this table is empty, your public website automatically displays the built-in static
            portfolio. Add your first project here to take over live management.
          </p>
          <button
            type="button"
            onClick={openAddModal}
            className="mt-6 inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#1F1F1F] px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#FAF7F2] hover:bg-[#33312E]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add First Project
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {projects.map((item, idx) => (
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
              <div className="flex min-w-0 items-center gap-3.5 sm:gap-4">
                <div
                  className="hidden cursor-grab text-[#9E978B] active:cursor-grabbing sm:block"
                  title="Drag to reorder"
                  aria-hidden="true"
                >
                  <GripVertical className="h-5 w-5" />
                </div>

                <img
                  src={item.cover_image_url}
                  alt={item.title}
                  loading="lazy"
                  className="h-16 w-22 shrink-0 rounded-xl bg-[#EAE2D3] object-cover sm:h-18 sm:w-24"
                />

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="truncate font-serif text-lg font-medium text-[#1F1F1F]">
                      {item.title}
                    </h3>
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.12em] ${
                        item.featured
                          ? 'bg-[#8A9A86]/18 text-[#3D4B3A]'
                          : 'bg-[#EAE2D3] text-[#5C5852]'
                      }`}
                    >
                      {item.featured ? 'Featured' : 'Hidden'}
                    </span>
                  </div>

                  <p className="mt-1 text-xs text-[#5C5852]">
                    <span className="font-medium text-[#8D6D3B]">{item.category}</span>
                    {item.location ? ` · ${item.location}` : ''}
                    {item.year ? ` · ${item.year}` : ''}
                    {item.gallery_image_urls?.length > 0
                      ? ` · +${item.gallery_image_urls.length} gallery photo${
                          item.gallery_image_urls.length > 1 ? 's' : ''
                        }`
                      : ''}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[#F2ECE1] pt-3 sm:border-t-0 sm:pt-0">
                <div className="flex items-center gap-1" role="group" aria-label={`Reorder ${item.title}`}>
                  <button
                    type="button"
                    disabled={idx === 0 || reordering}
                    onClick={() => void applyReorder(idx, idx - 1)}
                    aria-label={`Move ${item.title} up`}
                    className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[#D9D0C1] bg-white text-[#1F1F1F] transition-colors hover:border-[#B08D57] disabled:cursor-not-allowed disabled:opacity-35"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === projects.length - 1 || reordering}
                    onClick={() => void applyReorder(idx, idx + 1)}
                    aria-label={`Move ${item.title} down`}
                    className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[#D9D0C1] bg-white text-[#1F1F1F] transition-colors hover:border-[#B08D57] disabled:cursor-not-allowed disabled:opacity-35"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                </div>

                <button
                  type="button"
                  disabled={togglingId === item.id}
                  onClick={() => void handleToggleFeatured(item)}
                  aria-label={item.featured ? `Hide ${item.title}` : `Show ${item.title}`}
                  className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-[#D9D0C1] bg-white px-3 text-xs font-medium text-[#1F1F1F] transition-colors hover:border-[#B08D57] disabled:opacity-50"
                >
                  {item.featured ? (
                    <>
                      <EyeOff className="h-3.5 w-3.5 text-[#5C5852]" aria-hidden="true" />
                      <span>Hide</span>
                    </>
                  ) : (
                    <>
                      <Eye className="h-3.5 w-3.5 text-[#4A5A46]" aria-hidden="true" />
                      <span>Show</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => openEditModal(item)}
                  aria-label={`Edit ${item.title}`}
                  className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-[#D9D0C1] bg-white px-3 text-xs font-medium text-[#1F1F1F] transition-colors hover:border-[#B08D57]"
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Edit</span>
                </button>

                <button
                  type="button"
                  onClick={() => setDeleteTarget(item)}
                  aria-label={`Delete ${item.title}`}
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
          aria-labelledby="portfolio-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#181715]/60 p-4 backdrop-blur-xs"
          onClick={() => {
            if (!saving) setModalOpen(false);
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-[#E4DDD0] bg-[#FAF7F2] p-6 text-[#1F1F1F] shadow-2xl sm:p-8"
          >
            <div className="flex items-center justify-between gap-4 border-b border-[#E4DDD0] pb-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#8D6D3B]">
                  Selected Portfolio
                </p>
                <h2 id="portfolio-modal-title" className="mt-1 font-serif text-2xl font-medium">
                  {editingItem ? 'Edit Portfolio Project' : 'Add Portfolio Project'}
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
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label
                    htmlFor="pf-title"
                    className="block text-xs font-semibold uppercase tracking-[0.16em] text-[#5C5852]"
                  >
                    Project Title <span className="text-red-700">*</span>
                  </label>
                  <input
                    id="pf-title"
                    type="text"
                    value={form.title}
                    onChange={(e) => {
                      setForm((prev) => ({ ...prev, title: e.target.value }));
                      if (errors.title) setErrors((prev) => ({ ...prev, title: undefined }));
                    }}
                    placeholder="e.g. Modern Villa Living Lounge"
                    aria-invalid={Boolean(errors.title)}
                    className="mt-1.5 w-full rounded-xl border border-[#D9D0C1] bg-white px-4 py-2.5 text-sm text-[#1F1F1F] placeholder:text-[#9E978B] focus:border-[#B08D57] focus:outline-none"
                  />
                  {errors.title && <p className="mt-1 text-xs text-red-700">{errors.title}</p>}
                </div>

                <div>
                  <label
                    htmlFor="pf-category"
                    className="block text-xs font-semibold uppercase tracking-[0.16em] text-[#5C5852]"
                  >
                    Category <span className="text-red-700">*</span>
                  </label>
                  <select
                    id="pf-category"
                    value={form.category}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        category: e.target.value as CmsPortfolioCategory,
                      }))
                    }
                    className="mt-1.5 w-full rounded-xl border border-[#D9D0C1] bg-white px-4 py-2.5 text-sm text-[#1F1F1F] focus:border-[#B08D57] focus:outline-none"
                  >
                    {CMS_PORTFOLIO_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="pf-location"
                      className="block text-xs font-semibold uppercase tracking-[0.16em] text-[#5C5852]"
                    >
                      Location
                    </label>
                    <input
                      id="pf-location"
                      type="text"
                      value={form.location}
                      onChange={(e) => setForm((prev) => ({ ...prev, location: e.target.value }))}
                      placeholder="Kochi, Kerala"
                      className="mt-1.5 w-full rounded-xl border border-[#D9D0C1] bg-white px-3.5 py-2.5 text-sm text-[#1F1F1F] placeholder:text-[#9E978B] focus:border-[#B08D57] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="pf-year"
                      className="block text-xs font-semibold uppercase tracking-[0.16em] text-[#5C5852]"
                    >
                      Year
                    </label>
                    <input
                      id="pf-year"
                      type="text"
                      value={form.year}
                      onChange={(e) => {
                        setForm((prev) => ({ ...prev, year: e.target.value }));
                        if (errors.year) setErrors((prev) => ({ ...prev, year: undefined }));
                      }}
                      placeholder="2026"
                      aria-invalid={Boolean(errors.year)}
                      className="mt-1.5 w-full rounded-xl border border-[#D9D0C1] bg-white px-3.5 py-2.5 text-sm text-[#1F1F1F] placeholder:text-[#9E978B] focus:border-[#B08D57] focus:outline-none"
                    />
                    {errors.year && <p className="mt-1 text-xs text-red-700">{errors.year}</p>}
                  </div>
                </div>
              </div>

              <div>
                <label
                  htmlFor="pf-description"
                  className="block text-xs font-semibold uppercase tracking-[0.16em] text-[#5C5852]"
                >
                  Description <span className="text-red-700">*</span>
                </label>
                <textarea
                  id="pf-description"
                  rows={3}
                  value={form.description}
                  onChange={(e) => {
                    setForm((prev) => ({ ...prev, description: e.target.value }));
                    if (errors.description) setErrors((prev) => ({ ...prev, description: undefined }));
                  }}
                  placeholder="Describe layout goals, materials, lighting mood, and 3D visualization highlights..."
                  aria-invalid={Boolean(errors.description)}
                  className="mt-1.5 w-full rounded-xl border border-[#D9D0C1] bg-white px-4 py-2.5 text-sm text-[#1F1F1F] placeholder:text-[#9E978B] focus:border-[#B08D57] focus:outline-none"
                />
                {errors.description && (
                  <p className="mt-1 text-xs text-red-700">{errors.description}</p>
                )}
              </div>

              <SingleImageUploadField
                label="Cover Image"
                folder="portfolio"
                value={form.cover_image_url || null}
                required
                error={errors.cover_image_url}
                onChange={(url) => {
                  setForm((prev) => ({ ...prev, cover_image_url: url ?? '' }));
                  if (errors.cover_image_url) {
                    setErrors((prev) => ({ ...prev, cover_image_url: undefined }));
                  }
                }}
              />

              <MultiImageUploadField
                label="Gallery Images (Optional)"
                folder="portfolio"
                values={form.gallery_image_urls}
                onChange={(urls) => setForm((prev) => ({ ...prev, gallery_image_urls: urls }))}
              />

              <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-[#E4DDD0] bg-white px-4 py-3">
                <input
                  type="checkbox"
                  checked={form.featured}
                  onChange={(e) => setForm((prev) => ({ ...prev, featured: e.target.checked }))}
                  className="h-4 w-4 accent-[#1F1F1F]"
                />
                <span>
                  <span className="block text-sm font-medium text-[#1F1F1F]">
                    Featured on public site
                  </span>
                  <span className="block text-xs text-[#5C5852]">
                    Uncheck to save as a hidden draft.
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
                  {saving ? 'Saving...' : editingItem ? 'Save Changes' : 'Create Project'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Portfolio Project?"
        message={
          deleteTarget
            ? `Are you sure you want to permanently delete "${deleteTarget.title}"? This removes it from the public portfolio and storage.`
            : ''
        }
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void handleConfirmDelete()}
      />
    </div>
  );
}
