import { env } from 'cloudflare:workers'
import {
  DEFAULT_SETTINGS,
  SETTING_KEYS,
  type FileKind,
  type MediaItem,
  type SiteSettings,
} from '@/lib/media-config'

export async function readSettings(): Promise<SiteSettings> {
  const out: SiteSettings = { ...DEFAULT_SETTINGS }
  try {
    const res = await (env as any).DB.prepare(
      'SELECT key, value FROM settings',
    ).all()
    for (const row of res.results ?? []) {
      if ((SETTING_KEYS as readonly string[]).includes(row.key)) {
        out[row.key as keyof SiteSettings] = row.value
      }
    }
  } catch (err) {
    console.error('settings read failed', err)
  }
  return out
}

export async function listMedia(kind: FileKind): Promise<MediaItem[]> {
  try {
    const res = await (env as any).DB.prepare(
      'SELECT id, kind, title, file_name, mime, size, has_thumb, created_at FROM files WHERE kind = ? AND complete = 1 ORDER BY created_at DESC',
    )
      .bind(kind)
      .all()
    return (res.results ?? []).map((r: any) => ({
      id: r.id,
      kind: r.kind as FileKind,
      title: r.title,
      fileName: r.file_name,
      mime: r.mime,
      size: Number(r.size),
      hasThumb: Boolean(r.has_thumb),
      createdAt: new Date(Number(r.created_at) || Date.now()).toISOString(),
    }))
  } catch (err) {
    console.error('media list failed', err)
    return []
  }
}
