// Сжатие фото на клиенте перед загрузкой в Storage.
// Длинная сторона ≤ 1600 px, цель ~200 KB, жёсткий лимит bucket — 1 MB.
// WebP, если браузер умеет его кодировать (iOS Safari не умеет: toBlob('image/webp') отдаёт PNG) — иначе JPEG.

export const MAX_SIDE = 1600
export const TARGET_BYTES = 200 * 1024
/** Bucket принимает до 1 MB; оставляем запас. */
const HARD_LIMIT_BYTES = 950 * 1024
const QUALITIES = [0.82, 0.74, 0.66, 0.58, 0.5, 0.42]
const MIN_SIDE = 800

export type CompressedImage = {
  blob: Blob
  type: 'image/jpeg' | 'image/webp'
  ext: 'jpg' | 'webp'
  width: number
  height: number
}

/** Файл не удалось открыть как картинку (битый файл, неподдерживаемый формат). */
export class ImageDecodeError extends Error {
  constructor(cause?: unknown) {
    super('Не удалось открыть изображение', { cause })
    this.name = 'ImageDecodeError'
  }
}

/** Даже при минимальном качестве файл больше лимита bucket. */
export class ImageTooLargeError extends Error {
  constructor() {
    super('Фото слишком большое даже после сжатия')
    this.name = 'ImageTooLargeError'
  }
}

type Source = { image: CanvasImageSource; width: number; height: number; close: () => void }

async function decode(file: Blob): Promise<Source> {
  // 1) createImageBitmap с учётом EXIF-ориентации (фото с iPhone «лежат на боку» без этого).
  if (typeof createImageBitmap === 'function') {
    try {
      const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' })
      return { image: bmp, width: bmp.width, height: bmp.height, close: () => bmp.close() }
    } catch {
      // Старый Safari не знает опции или формата — пробуем через <img>.
    }
  }
  // 2) <img>: современные браузеры сами применяют EXIF-ориентацию (image-orientation: from-image).
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.decoding = 'async'
    img.src = url
    await img.decode()
    if (!img.naturalWidth || !img.naturalHeight) throw new Error('empty image')
    return { image: img, width: img.naturalWidth, height: img.naturalHeight, close: () => {} }
  } catch (e) {
    throw new ImageDecodeError(e)
  } finally {
    URL.revokeObjectURL(url)
  }
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas 2D недоступен')
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  return [canvas, ctx]
}

/** Область исходника, которую рисуем (для квадратной обрезки аватара). */
type Rect = { x: number; y: number; w: number; h: number }

/** Уменьшение «ступеньками» по 2× — заметно чище, чем одним drawImage с 4000 до 1600. */
function resize(src: Source, targetW: number, targetH: number, crop?: Rect): HTMLCanvasElement {
  let image: CanvasImageSource = src.image
  let { x, y, w, h } = crop ?? { x: 0, y: 0, w: src.width, h: src.height }
  while (w / 2 >= targetW && h / 2 >= targetH) {
    const nw = Math.round(w / 2)
    const nh = Math.round(h / 2)
    const [c, ctx] = makeCanvas(nw, nh)
    ctx.drawImage(image, x, y, w, h, 0, 0, nw, nh)
    image = c
    x = 0
    y = 0
    w = nw
    h = nh
  }
  const [canvas, ctx] = makeCanvas(targetW, targetH)
  // Прозрачный PNG → белый фон (в JPEG прозрачность стала бы чёрной).
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, targetW, targetH)
  ctx.drawImage(image, x, y, w, h, 0, 0, targetW, targetH)
  return canvas
}

function toBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality))
}

let webpSupport: boolean | null = null

/** Умеет ли браузер кодировать WebP. Проверяем по реальному blob.type, а не по запросу. */
async function canEncodeWebp(): Promise<boolean> {
  if (webpSupport != null) return webpSupport
  try {
    const [c] = makeCanvas(2, 2)
    const b = await toBlob(c, 'image/webp', 0.8)
    webpSupport = b?.type === 'image/webp'
  } catch {
    webpSupport = false
  }
  return webpSupport
}

function fit(w: number, h: number, maxSide: number): [number, number] {
  const scale = Math.min(1, maxSide / Math.max(w, h))
  return [Math.max(1, Math.round(w * scale)), Math.max(1, Math.round(h * scale))]
}

/**
 * Сжимает фото: длинная сторона ≤ 1600 px, качество снижается, пока файл > ~200 KB.
 * Если и при минимальном качестве больше — уменьшаем размер (до 800 px по длинной стороне).
 * Бросает ImageDecodeError (не картинка / HEIC без поддержки) и ImageTooLargeError.
 */
export async function compressImage(file: Blob): Promise<CompressedImage> {
  const src = await decode(file)
  try {
    const useWebp = await canEncodeWebp()
    const type = useWebp ? 'image/webp' : 'image/jpeg'
    let side = Math.min(MAX_SIDE, Math.max(src.width, src.height))
    let best: CompressedImage | null = null

    for (;;) {
      const [w, h] = fit(src.width, src.height, side)
      const canvas = resize(src, w, h)
      for (const q of QUALITIES) {
        const blob = await toBlob(canvas, type, q)
        if (!blob) continue
        // Страховка: если браузер всё же вернул другой формат — переходим на JPEG.
        const actual = blob.type === 'image/webp' ? 'image/webp' : blob.type === 'image/jpeg' ? 'image/jpeg' : null
        if (!actual) {
          // Просили WebP, а получили что-то иное: один раз откатываемся на JPEG.
          // Если не удаётся даже JPEG, бросаем ошибку, иначе была бы бесконечная рекурсия.
          if (type !== 'image/webp') throw new ImageDecodeError()
          webpSupport = false
          return compressImage(file)
        }
        const result: CompressedImage = { blob, type: actual, ext: actual === 'image/webp' ? 'webp' : 'jpg', width: w, height: h }
        if (!best || blob.size < best.blob.size) best = result
        if (blob.size <= TARGET_BYTES) return result
      }
      // Канвас больше не нужен — освобождаем память (важно на iPhone).
      canvas.width = 0
      canvas.height = 0
      if (side <= MIN_SIDE) break
      side = Math.max(MIN_SIDE, Math.round(side * 0.8))
    }

    if (best && best.blob.size <= HARD_LIMIT_BYTES) return best
    throw new ImageTooLargeError()
  } finally {
    src.close()
  }
}

export const AVATAR_SIDE = 512
const AVATAR_TARGET_BYTES = 120 * 1024

/**
 * Аватар: квадратная обрезка по центру, сторона ≤ 512 px, качество снижается, пока файл > ~120 KB.
 * Бросает ImageDecodeError и ImageTooLargeError (как compressImage).
 */
export async function compressAvatar(file: Blob): Promise<CompressedImage> {
  const src = await decode(file)
  try {
    const useWebp = await canEncodeWebp()
    const type = useWebp ? 'image/webp' : 'image/jpeg'
    const sq = Math.min(src.width, src.height)
    const crop: Rect = { x: Math.floor((src.width - sq) / 2), y: Math.floor((src.height - sq) / 2), w: sq, h: sq }
    const side = Math.max(1, Math.min(AVATAR_SIDE, sq))
    const canvas = resize(src, side, side, crop)
    let best: CompressedImage | null = null
    try {
      for (const q of QUALITIES) {
        const blob = await toBlob(canvas, type, q)
        if (!blob) continue
        const actual = blob.type === 'image/webp' ? 'image/webp' : blob.type === 'image/jpeg' ? 'image/jpeg' : null
        if (!actual) {
          if (type !== 'image/webp') throw new ImageDecodeError()
          webpSupport = false
          return compressAvatar(file)
        }
        const result: CompressedImage = { blob, type: actual, ext: actual === 'image/webp' ? 'webp' : 'jpg', width: side, height: side }
        if (!best || blob.size < best.blob.size) best = result
        if (blob.size <= AVATAR_TARGET_BYTES) return result
      }
    } finally {
      canvas.width = 0
      canvas.height = 0
    }
    if (best && best.blob.size <= HARD_LIMIT_BYTES) return best
    throw new ImageTooLargeError()
  } finally {
    src.close()
  }
}
