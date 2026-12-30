/** Must match atd-backend `profile-avatars` limits. */
export const AVATAR_MAX_BYTES = 400 * 1024
export const AVATAR_ACCEPT = 'image/png,image/jpeg,image/webp'
export const AVATAR_MIME = new Set(['image/png', 'image/jpeg', 'image/jpg', 'image/webp'])

export function formatAvatarMaxSize() {
  return `${Math.round(AVATAR_MAX_BYTES / 1024)} KB`
}

export function validateAvatarFile(file: File): string | null {
  if (!AVATAR_MIME.has(file.type)) {
    return 'Use a PNG, JPEG, or WebP image for your profile photo.'
  }
  if (file.size > AVATAR_MAX_BYTES) {
    return `Image is too large. Maximum size is ${formatAvatarMaxSize()}.`
  }
  if (file.size < 8) {
    return 'That file does not look like a valid image.'
  }
  return null
}