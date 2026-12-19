import { and, desc, eq } from 'drizzle-orm'
import { db } from '../../../db/index.js'
import { files, settings } from '../../../db/schema.js'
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
    const rows = await db.select().from(settings)
    for (const row of rows) {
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
    const rows = await db
      .select()
      .from(files)
      .where(and(eq(files.kind, kind), eq(files.complete, true)))
      .orderBy(desc(files.createdAt))
    return rows.map((r) => ({
      id: r.id,
      kind: r.kind as FileKind,
      title: r.title,
      fileName: r.fileName,
      mime: r.mime,
      size: r.size,
      hasThumb: Boolean(r.hasThumb),
      createdAt:
        r.createdAt instanceof Date
          ? r.createdAt.toISOString()
          : new Date(Number(r.createdAt) || Date.now()).toISOString(),
    }))
  } catch (err) {
    console.error('media list failed', err)
    return []
  }
}
