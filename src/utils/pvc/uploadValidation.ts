export const MAX_FILE_SIZE_BYTES = 20 * 1024 * 1024; // 20 MB
export const SUPPORTED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;

export const ACCEPTED_FILE_INPUT = '.jpg,.jpeg,.png,.webp';

/** Pure validation — returns an error message, or null when the file is acceptable. */
export function validateImageFile(input: { type: string; size: number }): string | null {
  if (!(SUPPORTED_IMAGE_TYPES as readonly string[]).includes(input.type)) {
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
