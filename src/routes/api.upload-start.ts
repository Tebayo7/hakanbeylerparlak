import { createFileRoute } from '@tanstack/react-router'
import { env } from 'cloudflare:workers'
import { z } from 'zod'
import { isAdminRequest, unauthorized } from '@/lib/server/auth'
import { CHUNK_SIZE, MAX_SIZE } from '@/lib/media-config'

const input = z.object({
  kind: z.enum(['photo', 'video', 'gif', 'asset']),
  title: z.string().trim().max(200).default(''),
  fileName: z.string().trim().min(1).max(255),
  mime: z.string().trim().min(1).max(100),
  size: z.number().int().positive(),
})

const ALLOWED: Record<string, RegExp> = {
  photo: /^image\//,
  gif: /^image\//,
  video: /^video\//,
  asset: /^image\//,
}

export const Route = createFileRoute('/api/upload-start')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        if (!isAdminRequest(request)) return unauthorized()
        let body: unknown
        try {
          body = await request.json()
        } catch {
          return Response.json({ error: 'Geçersiz istek' }, { status: 400 })
        }
        const parsed = input.safeParse(body)
        if (!parsed.success)
          return Response.json(
            { error: 'Eksik dosya bilgisi' },
            { status: 400 },
          )
        const d = parsed.data
        if (!ALLOWED[d.kind].test(d.mime)) {
          return Response.json(
            { error: 'Bu bölüme bu dosya türü yüklenemez.' },
            { status: 400 },
          )
        }
        if (d.size > MAX_SIZE[d.kind]) {
          return Response.json({ error: 'Dosya çok büyük.' }, { status: 413 })
        }
        const id = crypto.randomUUID()
        const chunkCount = Math.ceil(d.size / CHUNK_SIZE)
        await (env as any).DB.prepare(
          'INSERT INTO files (id, kind, title, file_name, mime, size, chunk_size, chunk_count, has_thumb, complete, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, 0, ?)',
        )
          .bind(
            id,
            d.kind,
            d.title,
            d.fileName,
            d.mime,
            d.size,
            CHUNK_SIZE,
            chunkCount,
            Date.now(),
          )
          .run()
        return Response.json({ id, chunkSize: CHUNK_SIZE, chunkCount })
      },
    },
  },
})
