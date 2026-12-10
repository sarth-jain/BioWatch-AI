export const ALLOWED_IMAGE_ACCEPT =
    'image/jpeg,image/png,image/webp,image/gif,image/heic,image/heif,.jpg,.jpeg,.png,.webp,.gif,.heic,.heif';

const ALLOWED_IMAGE_MIME_TYPES = new Set([
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/gif',
    'image/heic',
    'image/heif',
]);

const EXTENSION_TO_MIME = {
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    png: 'image/png',
    webp: 'image/webp',
    gif: 'image/gif',
    heic: 'image/heic',
    heif: 'image/heif',
};

/**
 * Validates that a selected file is an allowed raster image within maxBytes.
 * Returns { valid: true, contentType } or { valid: false, error }.
 */
export function validateImageFile(file, maxBytes) {
    if (!file) {
        return { valid: false, error: 'No file selected.' };
    }

    if (file.size > maxBytes) {
        const maxMb = Math.round(maxBytes / (1024 * 1024));
        return { valid: false, error: `Image must be under ${maxMb}MB.` };
    }

    const ext = file.name?.split('.').pop()?.toLowerCase() || '';
    const mime = file.type?.toLowerCase() || '';

    if (mime && ALLOWED_IMAGE_MIME_TYPES.has(mime)) {
        return { valid: true, contentType: mime };
    }

    // Some browsers omit file.type for HEIC/HEIF files; fall back only for known safe raster extensions
    // when MIME is empty or generic binary, never when MIME is explicitly disallowed (e.g. image/svg+xml).
    if ((!mime || mime === 'application/octet-stream') && EXTENSION_TO_MIME[ext]) {
        return { valid: true, contentType: EXTENSION_TO_MIME[ext] };
    }

    return {
        valid: false,
        error: 'Unsupported file format. Allowed formats: JPG, PNG, WebP, GIF, HEIC.',
    };
}
