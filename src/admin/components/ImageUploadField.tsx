import { useId, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ImagePlus,
  Loader2,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { formatFileSize } from '../../lib/imageCompression';
import { uploadSiteMediaImage } from '../../services/cmsApi';

interface DropzoneProps {
  id: string;
  multiple: boolean;
  uploading: boolean;
  helperText: string;
  onFilesSelected: (files: FileList | File[]) => void;
}

function UploadDropzone({ id, multiple, uploading, helperText, onFilesSelected }: DropzoneProps) {
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!uploading) setDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setDragging(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setDragging(false);
    if (uploading) return;
    if (e.dataTransfer.files?.length) {
      onFilesSelected(e.dataTransfer.files);
    }
  };

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`rounded-xl border-2 border-dashed p-5 text-center transition-colors ${
        dragging
          ? 'border-[#B08D57] bg-[#F2ECE1]'
          : 'border-[#D9D0C1] bg-[#FAF7F2]/60 hover:border-[#B08D57]/70'
      }`}
    >
      <input
        ref={inputRef}
        id={id}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple={multiple}
        disabled={uploading}
        onChange={(e) => {
          if (e.target.files?.length) {
            onFilesSelected(e.target.files);
          }
          e.target.value = '';
        }}
        className="sr-only"
      />

      <div className="flex flex-col items-center gap-2">
        <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#8D6D3B] shadow-xs">
          {uploading ? (
            <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
          ) : (
            <UploadCloud className="h-5 w-5" aria-hidden="true" />
          )}
        </span>
        <p className="text-sm font-medium text-[#1F1F1F]">
          {uploading ? 'Optimizing & uploading image...' : 'Drag & drop image here'}
        </p>
        <p className="text-xs text-[#5C5852]">{helperText}</p>
        <button
          type="button"
          disabled={uploading}
          onClick={() => inputRef.current?.click()}
          className="mt-1 inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#D9D0C1] bg-white px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-[#1F1F1F] transition-colors hover:border-[#B08D57] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
          {multiple ? 'Select Images' : 'Browse File'}
        </button>
      </div>
    </div>
  );
}

interface SingleImageUploadFieldProps {
  label: string;
  folder: 'portfolio' | 'perspectives';
  value: string | null;
  onChange: (url: string | null) => void;
  required?: boolean;
  error?: string;
  helperText?: string;
}

export function SingleImageUploadField({
  label,
  folder,
  value,
  onChange,
  required = false,
  error,
  helperText = 'JPG, PNG, or WebP · Max 5 MB · Auto-compressed to ~1600px wide',
}: SingleImageUploadFieldProps) {
  const inputId = useId();
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [compressionNote, setCompressionNote] = useState<string | null>(null);

  const handleFilesSelected = async (files: FileList | File[]) => {
    const first = files[0];
    if (!first) return;
    setUploadError(null);
    setCompressionNote(null);
    setUploading(true);
    try {
      const result = await uploadSiteMediaImage(first, folder);
      onChange(result.url);
      if (result.compressedBytes < result.originalBytes) {
        setCompressionNote(
          `Optimized ${formatFileSize(result.originalBytes)} → ${formatFileSize(result.compressedBytes)}`,
        );
      } else {
        setCompressionNote(`Uploaded ${formatFileSize(result.compressedBytes)}`);
      }
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Image upload failed.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={inputId} className="block text-xs font-semibold uppercase tracking-[0.16em] text-[#5C5852]">
          {label}
          {required && <span className="ml-1 text-red-700">*</span>}
        </label>
        {compressionNote && (
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#4A5A46]">
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            {compressionNote}
          </span>
        )}
      </div>

      {value ? (
        <div className="overflow-hidden rounded-xl border border-[#D9D0C1] bg-white p-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <img
              src={value}
              alt={`${label} preview`}
              className="h-32 w-full rounded-lg object-cover sm:h-24 sm:w-32"
            />
            <div className="min-w-0 flex-1 space-y-2">
              <p className="truncate text-xs text-[#5C5852]">{value}</p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => {
                    onChange(null);
                    setCompressionNote(null);
                  }}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-700 transition-colors hover:bg-red-100"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Remove
                </button>
              </div>
            </div>
          </div>
          <div className="mt-3 border-t border-[#E4DDD0] pt-3">
            <UploadDropzone
              id={inputId}
              multiple={false}
              uploading={uploading}
              helperText={`Replace image · ${helperText}`}
              onFilesSelected={(files) => void handleFilesSelected(files)}
            />
          </div>
        </div>
      ) : (
        <UploadDropzone
          id={inputId}
          multiple={false}
          uploading={uploading}
          helperText={helperText}
          onFilesSelected={(files) => void handleFilesSelected(files)}
        />
      )}

      {(uploadError || error) && (
        <p role="alert" className="inline-flex items-center gap-1.5 text-xs font-medium text-red-700">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{uploadError ?? error}</span>
        </p>
      )}
    </div>
  );
}

interface MultiImageUploadFieldProps {
  label: string;
  folder: 'portfolio';
  values: string[];
  onChange: (urls: string[]) => void;
  helperText?: string;
}

export function MultiImageUploadField({
  label,
  folder,
  values,
  onChange,
  helperText = 'Upload multiple gallery views · JPG, PNG, or WebP · Max 5 MB each',
}: MultiImageUploadFieldProps) {
  const inputId = useId();
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadNote, setUploadNote] = useState<string | null>(null);

  const handleFilesSelected = async (files: FileList | File[]) => {
    const list = Array.from(files);
    if (list.length === 0) return;

    setUploadError(null);
    setUploadNote(null);
    setUploading(true);

    const results = await Promise.allSettled(list.map((f) => uploadSiteMediaImage(f, folder)));
    const addedUrls: string[] = [];
    const errors: string[] = [];

    results.forEach((res) => {
      if (res.status === 'fulfilled') {
        addedUrls.push(res.value.url);
      } else {
        errors.push(res.reason instanceof Error ? res.reason.message : 'Upload failed.');
      }
    });

    if (addedUrls.length > 0) {
      onChange([...values, ...addedUrls]);
      setUploadNote(
        `Uploaded ${addedUrls.length} gallery image${addedUrls.length > 1 ? 's' : ''}`,
      );
    }
    if (errors.length > 0) {
      setUploadError(errors[0]);
    }
    setUploading(false);
  };

  const moveItem = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= values.length) return;
    const next = [...values];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  };

  const removeItem = (index: number) => {
    onChange(values.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={inputId} className="block text-xs font-semibold uppercase tracking-[0.16em] text-[#5C5852]">
          {label}
        </label>
        {uploadNote && (
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#4A5A46]">
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            {uploadNote}
          </span>
        )}
      </div>

      {values.length > 0 && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
          {values.map((url, idx) => (
            <div
              key={`${url}-${idx}`}
              className="group relative overflow-hidden rounded-xl border border-[#E4DDD0] bg-white"
            >
              <img
                src={url}
                alt={`Gallery image ${idx + 1}`}
                loading="lazy"
                className="aspect-[4/3] w-full object-cover"
              />
              <div className="flex items-center justify-between border-t border-[#E4DDD0] bg-[#FAF7F2] px-2 py-1.5">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveItem(idx, -1)}
                    aria-label={`Move gallery image ${idx + 1} left`}
                    className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded border border-[#D9D0C1] bg-white text-[#1F1F1F] disabled:cursor-not-allowed disabled:opacity-35"
                  >
                    <ArrowLeft className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === values.length - 1}
                    onClick={() => moveItem(idx, 1)}
                    aria-label={`Move gallery image ${idx + 1} right`}
                    className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded border border-[#D9D0C1] bg-white text-[#1F1F1F] disabled:cursor-not-allowed disabled:opacity-35"
                  >
                    <ArrowRight className="h-3 w-3" />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => removeItem(idx)}
                  aria-label={`Remove gallery image ${idx + 1}`}
                  className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded text-red-700 transition-colors hover:bg-red-100"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <UploadDropzone
        id={inputId}
        multiple
        uploading={uploading}
        helperText={helperText}
        onFilesSelected={(files) => void handleFilesSelected(files)}
      />

      {uploadError && (
        <p role="alert" className="inline-flex items-center gap-1.5 text-xs font-medium text-red-700">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{uploadError}</span>
        </p>
      )}
    </div>
  );
}
