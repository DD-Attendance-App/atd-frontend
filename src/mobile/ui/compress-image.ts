/** Client-side JPEG compress for profile photos. Does not send original bytes. */
export async function compressImageFile(file: File, maxEdge = 512, quality = 0.82): Promise<Blob> {
  if (!file.type.startsWith('image/')) throw new Error('Choose a photo (PNG, JPEG, or WebP).')
  if (file.size > 8 * 1024 * 1024) throw new Error('Photo is too large (max 8 MB before compress).')
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height))
  const w = Math.max(1, Math.round(bitmap.width * scale))
  const h = Math.max(1, Math.round(bitmap.height * scale))
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Could not process photo on this device.')
  ctx.drawImage(bitmap, 0, 0, w, h)
  bitmap.close()
  const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', quality))
  if (!blob) throw new Error('Could not compress photo.')
  if (blob.size > 400 * 1024) {
    const tighter = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.65))
    if (tighter && tighter.size <= 400 * 1024) return tighter
    throw new Error('Photo is still too large after compress. Try a simpler image.')
  }
  return blob
}