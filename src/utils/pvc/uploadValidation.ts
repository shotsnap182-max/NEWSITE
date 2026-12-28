export const MAX_FILE_SIZE_BYTES = 20 * 1024 * 1024; // 20 MB
export const SUPPORTED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
export const SUPPORTED_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp'] as const;

export const ACCEPTED_FILE_INPUT = SUPPORTED_EXTENSIONS.join(',');

function hasSupportedExtension(name?: string): boolean {
  if (!name) return false;
  const lower = name.trim().toLowerCase();
  const dotIndex = lower.lastIndexOf('.');
  if (dotIndex <= 0) return false;
  const ext = lower.slice(dotIndex);
  return (SUPPORTED_EXTENSIONS as readonly string[]).includes(ext);
}

/**
 * Pure metadata validation — returns an error message, or null when the file
 * is acceptable. When a MIME type is present, it is authoritative (a file
 * with an unsupported MIME type is rejected even if its extension looks valid).
 * Only when a browser leaves the MIME type empty does it fall back to checking
 * the file extension. Note: callers decoding the file via Image/canvas also
 * reject unreadable or spoofed content.
 */
export function validateImageFile(input: { type: string; size: number; name?: string }): string | null {
  const mime = (input.type ?? '').trim().toLowerCase();

  if (mime.length > 0) {
    if (!(SUPPORTED_IMAGE_TYPES as readonly string[]).includes(mime)) {
      return 'Unsupported file type. Please upload a JPG, JPEG, PNG or WebP image.';
    }
  } else if (!hasSupportedExtension(input.name)) {
    return 'Unsupported file type. Please upload a JPG, JPEG, PNG or WebP image.';
  }

  if (!Number.isFinite(input.size) || input.size <= 0) {
    return 'This file appears to be empty or corrupted. Please try a different image.';
  }
  if (input.size > MAX_FILE_SIZE_BYTES) {
    return 'This file is larger than the 20 MB limit. Please upload a smaller image.';
  }
  return null;
}
