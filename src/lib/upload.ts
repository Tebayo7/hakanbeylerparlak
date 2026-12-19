import type { FileKind } from '@/lib/media-config'

type Progress = (fraction: number) => void

async function json<T>(res: Response): Promise<T> {
  const data = await res.json().catch(() => ({}))
  if (!res.ok)
    throw new Error(
      (data as { error?: string }).error ?? 'Bir şeyler ters gitti',
    )
  return data as T
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = src
  })
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  type = 'image/webp',
  quality = 0.85,
) {
  return new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, type, quality),
  )
}

/** Downscale an image file (keeps transparency). Returns null if it fails. */
export async function resizeImage(file: Blob, maxSide: number, quality = 0.85) {
  const url = URL.createObjectURL(file)
  try {
    const img = await loadImage(url)
    const scale = Math.min(
      1,
      maxSide / Math.max(img.naturalWidth, img.naturalHeight),
    )
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale))
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale))
    canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height)
    return await canvasToBlob(canvas, 'image/webp', quality)
  } catch {
    return null
  } finally {
    URL.revokeObjectURL(url)
  }
}

/** Grab a poster frame from a video file. */
async function videoPoster(file: File) {
  const url = URL.createObjectURL(file)
  try {
    const video = document.createElement('video')
    video.muted = true
    video.playsInline = true
    video.preload = 'auto'
    video.src = url
    await new Promise<void>((resolve, reject) => {
      const t = setTimeout(() => reject(new Error('timeout')), 8000)
      video.onloadeddata = () => {
        video.currentTime = Math.min(1, (video.duration || 2) / 2)
      }
      video.onseeked = () => {
        clearTimeout(t)
        resolve()
      }
      video.onerror = () => {
        clearTimeout(t)
        reject(new Error('video'))
      }
    })
    const scale = Math.min(
      1,
      800 / Math.max(video.videoWidth, video.videoHeight),
    )
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(video.videoWidth * scale)
    canvas.height = Math.round(video.videoHeight * scale)
    canvas.getContext('2d')!.drawImage(video, 0, 0, canvas.width, canvas.height)
    return await canvasToBlob(canvas, 'image/webp', 0.8)
  } catch {
    return null
  } finally {
    URL.revokeObjectURL(url)
  }
}

/** Upload any file in chunks. Returns the new file id. */
export async function uploadFile(
  kind: FileKind,
  file: Blob,
  opts: {
    title?: string
    fileName: string
    onProgress?: Progress
    thumb?: Blob | null
  },
) {
  const start = await json<{
    id: string
    chunkSize: number
    chunkCount: number
  }>(
    await fetch('/api/upload-start', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        kind,
        title: opts.title ?? '',
        fileName: opts.fileName,
        mime: file.type || 'application/octet-stream',
        size: file.size,
      }),
    }),
  )
  for (let i = 0; i < start.chunkCount; i++) {
    const part = file.slice(i * start.chunkSize, (i + 1) * start.chunkSize)
    let attempt = 0
    for (;;) {
      try {
        await json(
          await fetch(`/api/upload/${start.id}?index=${i}`, {
            method: 'POST',
            body: part,
          }),
        )
        break
      } catch (err) {
        if (++attempt >= 3) throw err
      }
    }
    opts.onProgress?.((i + 1) / start.chunkCount)
  }
  if (opts.thumb) {
    await fetch(`/api/upload/${start.id}?thumb=1`, {
      method: 'POST',
      body: opts.thumb,
    }).catch(() => undefined)
  }
  await json(await fetch(`/api/upload/${start.id}`, { method: 'POST' }))
  return start.id
}

/** Gallery upload: creates a preview for photos/videos automatically. */
export async function uploadGalleryFile(
  kind: 'photo' | 'video' | 'gif',
  file: File,
  title: string,
  onProgress?: Progress,
) {
  let thumb: Blob | null = null
  if (kind === 'photo') thumb = await resizeImage(file, 900, 0.8)
  if (kind === 'video') thumb = await videoPoster(file)
  return uploadFile(kind, file, {
    title,
    fileName: file.name,
    onProgress,
    thumb,
  })
}

/** Site/game picture upload: shrinks the image first (GIFs stay animated). */
export async function uploadAsset(file: File, maxSide: number) {
  let blob: Blob = file
  let name = file.name
  if (file.type !== 'image/gif') {
    const small = await resizeImage(file, maxSide, 0.88)
    if (small) {
      blob = small
      name = name.replace(/\.[^.]+$/, '') + '.webp'
    }
  }
  return uploadFile('asset', blob, { fileName: name })
}

export async function saveSettings(values: Record<string, string | null>) {
  return json(
    await fetch('/api/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(values),
    }),
  )
}

/** Download a file of any size by fetching it in byte ranges. */
export async function downloadMedia(
  id: string,
  fileName: string,
  size: number,
  onProgress?: Progress,
) {
  const parts: ArrayBuffer[] = []
  let offset = 0
  let type = 'application/octet-stream'
  while (offset < size) {
    const res = await fetch(`/api/media/${id}`, {
      headers: { Range: `bytes=${offset}-` },
    })
    if (!res.ok) throw new Error('İndirilemedi')
    type = res.headers.get('content-type') ?? type
    const buf = await res.arrayBuffer()
    if (res.status === 200) {
      parts.length = 0
      parts.push(buf)
      break
    }
    if (buf.byteLength === 0) break
    parts.push(buf)
    offset += buf.byteLength
    onProgress?.(Math.min(1, offset / size))
  }
  const url = URL.createObjectURL(new Blob(parts, { type }))
  const a = document.createElement('a')
  a.href = url
  a.download = fileName
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

export async function deleteMedia(id: string) {
  return json(await fetch(`/api/media/${id}`, { method: 'DELETE' }))
}

export async function login(password: string) {
  return json(
    await fetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    }),
  )
}

export async function logout() {
  return json(await fetch('/api/login', { method: 'DELETE' }))
}
