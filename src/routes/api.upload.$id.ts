import { createFileRoute } from '@tanstack/react-router'
import { eq } from 'drizzle-orm'
import { db } from '../../db/index.js'
import { files } from '../../db/schema.js'
import { isAdminRequest, unauthorized } from '@/lib/server/auth'
import { chunkKey, mediaStore, thumbKey } from '@/lib/server/storage'

async function findFile(id: string) {
  const [row] = await db.select().from(files).where(eq(files.id, id))
  return row
}

export const Route = createFileRoute('/api/upload/$id')({
  server: {
    handlers: {
      /** PUT ?index=N  -> one chunk;  PUT ?thumb=1 -> preview image */
      PUT: async ({ request, params }) => {
        if (!isAdminRequest(request)) return unauthorized()
        const row = await findFile(params.id)
        if (!row)
          return Response.json({ error: 'Dosya bulunamadı' }, { status: 404 })
        if (row.complete)
          return Response.json(
            { error: 'Yükleme zaten bitti' },
            { status: 409 },
          )
        const url = new URL(request.url)
        const bytes = await request.arrayBuffer()
        if (url.searchParams.get('thumb') === '1') {
          if (bytes.byteLength > 2 * 1024 * 1024) {
            return Response.json(
              { error: 'Önizleme çok büyük' },
              { status: 413 },
            )
          }
          await mediaStore().set(thumbKey(row.id), bytes)
          await db
            .update(files)
            .set({ hasThumb: true })
            .where(eq(files.id, row.id))
          return Response.json({ ok: true })
        }
        const index = Number(url.searchParams.get('index'))
        if (!Number.isInteger(index) || index < 0 || index >= row.chunkCount) {
          return Response.json({ error: 'Geçersiz parça' }, { status: 400 })
        }
        const expected =
          index === row.chunkCount - 1
            ? row.size - index * row.chunkSize
            : row.chunkSize
        if (bytes.byteLength !== expected) {
          return Response.json(
            { error: 'Parça boyutu uyuşmuyor' },
            { status: 400 },
          )
        }
        await mediaStore().set(chunkKey(row.id, index), bytes)
        return Response.json({ ok: true })
      },
      /** POST -> mark upload as finished once every chunk is stored */
      POST: async ({ request, params }) => {
        if (!isAdminRequest(request)) return unauthorized()
        const row = await findFile(params.id)
        if (!row)
          return Response.json({ error: 'Dosya bulunamadı' }, { status: 404 })
        const store = mediaStore()
        for (let i = 0; i < row.chunkCount; i++) {
          const meta = await store.getMetadata(chunkKey(row.id, i))
          if (!meta)
            return Response.json({ error: 'Eksik parça var' }, { status: 400 })
        }
        await db
          .update(files)
          .set({ complete: true })
          .where(eq(files.id, row.id))
        return Response.json({ ok: true, id: row.id })
      },
    },
  },
})
