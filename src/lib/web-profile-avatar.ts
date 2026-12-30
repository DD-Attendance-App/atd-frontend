import { AVATAR_MAX_BYTES } from './avatar-upload'

/** Web profile picker: decode any image the browser can read, then emit a JPEG under the storage cap. */
export async function prepareWebProfileAvatar(file: File): Promise<Blob> {
  if (file.size < 8) throw new Error('That file does not look like a valid image.')
  const bitmap = await decodePhoto(file)
  try {
    let edge = Math.min(1600, Math.max(bitmap.width, bitmap.height, 1))
    let quality = 0.9
    let last: Blob | null = null
    for (let i = 0; i < 12; i++) {
      last = await drawJpeg(bitmap, edge, quality)
      if (last.size <= AVATAR_MAX_BYTES) return last
      quality = Math.max(0.42, quality - 0.08)
      edge = Math.max(240, Math.round(edge * 0.82))
    }
    if (last && last.size <= AVATAR_MAX_BYTES) return last
    throw new Error('Could not prepare this photo. Try another image.')
  } finally {
    bitmap.close()
  }
}

async function decodePhoto(file: File): Promise<ImageBitmap> {
  try {
    return await createImageBitmap(file)
  } catch {
    const url = URL.createObjectURL(file)
    try {
      const img = await loadHtmlImage(url)
      return await createImageBitmap(img)
    } catch {
      throw new Error('Could not read this image. Try another photo.')
    } finally {
      URL.revokeObjectURL(url)
    }
  }
}

function loadHtmlImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('decode'))
    img.src = src
  })
}

function drawJpeg(bitmap: ImageBitmap, maxEdge: number, quality: number) {
  const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height))
  const w = Math.max(1, Math.round(bitmap.width * scale))
  const h = Math.max(1, Math.round(bitmap.height * scale))
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) return Promise.reject(new Error('Could not process photo on this device.'))
  ctx.drawImage(bitmap, 0, 0, w, h)
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(blob => {
      if (!blob) reject(new Error('Could not convert photo.'))
      else resolve(blob)
    }, 'image/jpeg', quality)
  })
}
