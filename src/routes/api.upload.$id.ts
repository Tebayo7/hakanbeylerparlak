import { createFileRoute } from '@tanstack/react-router'
import { env } from 'cloudflare:workers'
import { isAdminRequest, unauthorized } from '@/lib/server/auth'
import { chunkKey, mediaStore, thumbKey } from '@/lib/server/storage'

async function findFile(id: string) {
  return await (env as any).DB.prepare('SELECT * FROM files WHERE id = ?')
    .bind(id)
    .first()
}

async function handleChunkUpload(request: Request, id: string) {
  if (!isAdminRequest(request)) return unauthorized()
  const row: any = await findFile(id)
  if (!row)
    return Response.json({ error: 'Dosya bulunamadı' }, { status: 404 })
  if (row.complete)
    return Response.json({ error: 'Yükleme zaten bitti' }, { status: 409 })
  const url = new URL(request.url)
  const bytes = await request.arrayBuffer()
  if (url.searchParams.get('thumb') === '1') {
    if (bytes.byteLength > 2 * 1024 * 1024) {
      return Response.json({ error: 'Önizleme çok büyük' }, { status: 413 })
    }
    await mediaStore().set(thumbKey(row.id), bytes)
    await (env as any).DB.prepare(
      'UPDATE files SET has_thumb = 1 WHERE id = ?',
    )
      .bind(row.id)
      .run()
    return Response.json({ ok: true })
  }
  const index = Number(url.searchParams.get('index'))
  const chunkCount = Number(row.chunk_count)
  const chunkSize = Number(row.chunk_size)
  const totalSize = Number(row.size)
  if (!Number.isInteger(index) || index < 0 || index >= chunkCount) {
    return Response.json({ error: 'Geçersiz parça' }, { status: 400 })
  }
  const expected =
    index === chunkCount - 1 ? totalSize - index * chunkSize : chunkSize
  if (bytes.byteLength !== expected) {
    return Response.json({ error: 'Parça boyutu uyuşmuyor' }, { status: 400 })
  }
  await mediaStore().set(chunkKey(row.id, index), bytes)
  return Response.json({ ok: true })
}

export const Route = createFileRoute('/api/upload/$id')({
  server: {
    handlers: {
      PUT: async ({ request, params }) => handleChunkUpload(request, params.id),
      POST: async ({ request, params }) => {
        const url = new URL(request.url)
        if (
          url.searchParams.has('index') ||
          url.searchParams.get('thumb') === '1'
        ) {
          return handleChunkUpload(request, params.id)
        }
        if (!isAdminRequest(request)) return unauthorized()
        const row: any = await findFile(params.id)
        if (!row)
          return Response.json({ error: 'Dosya bulunamadı' }, { status: 404 })
        const store = mediaStore()
        const chunkCount = Number(row.chunk_count)
        for (let i = 0; i < chunkCount; i++) {
          const meta = await store.getMetadata(chunkKey(row.id, i))
          if (!meta)
            return Response.json({ error: 'Eksik parça var' }, { status: 400 })
        }
        await (env as any).DB.prepare(
          'UPDATE files SET complete = 1 WHERE id = ?',
        )
          .bind(row.id)
          .run()
        return Response.json({ ok: true, id: row.id })
      },
    },
  },
})
