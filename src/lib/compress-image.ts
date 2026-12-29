const MAX_PX = 640
const QUALITY = 0.82

export async function compressImageFile(file: File, maxBytes = 400_000): Promise<Blob> {
  if (!file.type.startsWith('image/')) throw new Error('Choose a JPEG, PNG, or WebP photo.')
  if (file.size > 8 * 1024 * 1024) throw new Error('Photo must be under 8 MB.')
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, MAX_PX / Math.max(bitmap.width, bitmap.height))
  const w = Math.max(1, Math.round(bitmap.width * scale))
  const h = Math.max(1, Math.round(bitmap.height * scale))
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Could not process photo.')
  ctx.drawImage(bitmap, 0, 0, w, h)
  const blob: Blob | null = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', QUALITY))
  if (!blob) throw new Error('Could not compress photo.')
  if (blob.size > maxBytes) throw new Error('Photo is still too large after compression.')
  return blob
}