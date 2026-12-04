export const ACCEPTED_IMAGE_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
] as const;

export const MAX_IMAGE_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
export const TARGET_MAX_WIDTH_PX = 1600;
const JPEG_QUALITY = 0.84;
const WEBP_QUALITY = 0.85;

export interface CompressedImageResult {
  file: File;
  width: number;
  height: number;
  originalBytes: number;
  compressedBytes: number;
}

export function validateImageFile(file: File): string | null {
  const normalizedType = file.type.toLowerCase();
  const hasValidExt = /\.(jpe?g|png|webp)$/i.test(file.name);
  const isAcceptedMime = (ACCEPTED_IMAGE_MIME_TYPES as readonly string[]).includes(normalizedType);

  if (!isAcceptedMime && !hasValidExt) {
    return `"${file.name}" is not a supported image. Upload JPG, PNG, or WebP files only.`;
  }

  if (file.size > MAX_IMAGE_FILE_SIZE_BYTES) {
    return `"${file.name}" exceeds the 5 MB limit (${formatFileSize(file.size)}). Choose a smaller file.`;
  }

  return null;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not decode the selected image file.'));
    img.src = src;
  });
}

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), type, quality);
  });
}

/**
 * Compresses and resizes a JPG/PNG/WebP image client-side so its width
 * does not exceed 1600px before uploading to Supabase Storage.
 */
export async function compressImageFile(
  file: File,
  maxWidth = TARGET_MAX_WIDTH_PX,
): Promise<CompressedImageResult> {
  const validationError = validateImageFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadHtmlImage(objectUrl);
    const naturalWidth = img.naturalWidth || maxWidth;
    const naturalHeight = img.naturalHeight || maxWidth;

    const scale = naturalWidth > maxWidth ? maxWidth / naturalWidth : 1;
    const targetWidth = Math.max(1, Math.round(naturalWidth * scale));
    const targetHeight = Math.max(1, Math.round(naturalHeight * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return {
        file,
        width: naturalWidth,
        height: naturalHeight,
        originalBytes: file.size,
        compressedBytes: file.size,
      };
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

    const isJpeg = file.type === 'image/jpeg' || /\.jpe?g$/i.test(file.name);
    const outputMime = isJpeg ? 'image/jpeg' : 'image/webp';
    const quality = isJpeg ? JPEG_QUALITY : WEBP_QUALITY;

    let blob = await canvasToBlob(canvas, outputMime, quality);
    if (!blob && outputMime === 'image/webp') {
      // Fallback for environments without WebP canvas encoding
      blob = await canvasToBlob(canvas, 'image/jpeg', JPEG_QUALITY);
    }

    // Keep the original file if no resize occurred and the original is already smaller
    if (!blob || (scale === 1 && blob.size >= file.size)) {
      return {
        file,
        width: naturalWidth,
        height: naturalHeight,
        originalBytes: file.size,
        compressedBytes: file.size,
      };
    }

    const baseName = file.name.replace(/\.[^.]+$/, '');
    const ext = blob.type === 'image/jpeg' ? 'jpg' : 'webp';
    const compressedFile = new File([blob], `${baseName}.${ext}`, {
      type: blob.type,
      lastModified: Date.now(),
    });

    if (compressedFile.size > MAX_IMAGE_FILE_SIZE_BYTES) {
      throw new Error(`Compressed image still exceeds 5 MB (${formatFileSize(compressedFile.size)}).`);
    }

    return {
      file: compressedFile,
      width: targetWidth,
      height: targetHeight,
      originalBytes: file.size,
      compressedBytes: compressedFile.size,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
