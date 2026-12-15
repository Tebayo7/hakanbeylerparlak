import { createFileRoute } from '@tanstack/react-router'
import { eq } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '../../db/index.js'
import { files } from '../../db/schema.js'
import { isAdminRequest, unauthorized } from '@/lib/server/auth'
import { chunkKey, mediaStore, thumbKey } from '@/lib/server/storage'

const CACHE = 'public, max-age=86400'

function parseRange(header: string | null, size: number) {
  if (!header) return null
  const m = /^bytes=(\d*)-(\d*)$/.exec(header.trim())
  if (!m) return null
  let start: number
  let end: number
  if (m[1] === '') {
    const suffix = Number(m[2])
    if (!suffix) return null
    start = Math.max(0, size - suffix)
    end = size - 1
  } else {
    start = Number(m[1])
    end = m[2] === '' ? size - 1 : Math.min(Number(m[2]), size - 1)
  }
  if (start > end || start >= size) return 'invalid' as const
  return { start, end }
}

export const Route = createFileRoute('/api/media/$id')({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        const [row] = await db
          .select()
          .from(files)
          .where(eq(files.id, params.id))
        if (!row || !row.complete)
          return new Response('Bulunamadı', { status: 404 })
        const store = mediaStore()
        const url = new URL(request.url)

        if (url.searchParams.get('thumb') === '1' && row.hasThumb) {
          const thumb = await store.get(thumbKey(row.id), {
            type: 'arrayBuffer',
          })
          if (thumb) {
            return new Response(thumb, {
              headers: { 'Content-Type': 'image/webp', 'Cache-Control': CACHE },
            })
          }
        }

        const range = parseRange(request.headers.get('range'), row.size)
        if (range === 'invalid') {
          return new Response(null, {
            status: 416,
            headers: { 'Content-Range': `bytes */${row.size}` },
          })
        }

        if (range) {
          // Serve at most one stored chunk per response; browsers request the rest.
          const index = Math.floor(range.start / row.chunkSize)
          const chunkStart = index * row.chunkSize
          const chunk = await store.get(chunkKey(row.id, index), {
            type: 'arrayBuffer',
          })
          if (!chunk) return new Response('Bulunamadı', { status: 404 })
          const end = Math.min(range.end, chunkStart + chunk.byteLength - 1)
          const body = chunk.slice(
            range.start - chunkStart,
            end - chunkStart + 1,
          )
          return new Response(body, {
            status: 206,
            headers: {
              'Content-Type': row.mime,
              'Content-Length': String(body.byteLength),
              'Content-Range': `bytes ${range.start}-${end}/${row.size}`,
              'Accept-Ranges': 'bytes',
              'Cache-Control': CACHE,
            },
          })
        }

        const headers: Record<string, string> = {
          'Content-Type': row.mime,
          'Content-Length': String(row.size),
          'Accept-Ranges': 'bytes',
          'Cache-Control': CACHE,
        }
        if (url.searchParams.get('download') === '1') {
          headers['Content-Disposition'] =
            `attachment; filename*=UTF-8''${encodeURIComponent(row.fileName)}`
        }

        if (row.chunkCount === 1) {
          const only = await store.get(chunkKey(row.id, 0), {
            type: 'arrayBuffer',
          })
          if (!only) return new Response('Bulunamadı', { status: 404 })
          return new Response(only, { headers })
        }

        let i = 0
        const stream = new ReadableStream<Uint8Array>({
          async pull(controller) {
            if (i >= row.chunkCount) return controller.close()
            const part = await store.get(chunkKey(row.id, i++), {
              type: 'arrayBuffer',
            })
            if (!part) return controller.error(new Error('missing chunk'))
            controller.enqueue(new Uint8Array(part))
          },
        })
        return new Response(stream, { headers })
      },

      PATCH: async ({ request, params }) => {
        if (!isAdminRequest(request)) return unauthorized()
        const parsed = z
          .object({ title: z.string().trim().max(200) })
          .safeParse(await request.json().catch(() => null))
        if (!parsed.success)
          return Response.json({ error: 'Geçersiz başlık' }, { status: 400 })
        await db
          .update(files)
          .set({ title: parsed.data.title })
          .where(eq(files.id, params.id))
        return Response.json({ ok: true })
      },

      DELETE: async ({ request, params }) => {
        if (!isAdminRequest(request)) return unauthorized()
        const [row] = await db
          .select()
          .from(files)
          .where(eq(files.id, params.id))
        if (!row) return Response.json({ ok: true })
        const store = mediaStore()
        for (let i = 0; i < row.chunkCount; i++)
          await store.delete(chunkKey(row.id, i))
        await store.delete(thumbKey(row.id))
        await db.delete(files).where(eq(files.id, row.id))
        return Response.json({ ok: true })
      },
    },
  },
})
