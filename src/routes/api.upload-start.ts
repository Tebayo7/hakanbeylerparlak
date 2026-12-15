import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import { db } from '../../db/index.js'
import { files } from '../../db/schema.js'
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
        await db.insert(files).values({
          id,
          kind: d.kind,
          title: d.title,
          fileName: d.fileName,
          mime: d.mime,
          size: d.size,
          chunkCount,
          chunkSize: CHUNK_SIZE,
        })
        return Response.json({ id, chunkSize: CHUNK_SIZE, chunkCount })
      },
    },
  },
})
