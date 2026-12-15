import { createFileRoute } from '@tanstack/react-router'
import { and, asc, desc, eq, gt } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '../../db/index.js'
import { chatMessages } from '../../db/schema.js'
import { isAdminRequest, unauthorized } from '@/lib/server/auth'

const HISTORY = 60

const postInput = z.object({
  name: z.string().trim().min(1).max(24),
  body: z.string().trim().min(1).max(500),
})

type Row = typeof chatMessages.$inferSelect

function toJson(r: Row) {
  return {
    id: r.id,
    name: r.name,
    body: r.body,
    createdAt: r.createdAt.toISOString(),
  }
}

const noStore = { 'Cache-Control': 'no-store' }

export const Route = createFileRoute('/api/chat')({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url)
        const after = Number(url.searchParams.get('after'))
        try {
          let rows: Row[]
          if (Number.isInteger(after) && after > 0) {
            rows = await db
              .select()
              .from(chatMessages)
              .where(gt(chatMessages.id, after))
              .orderBy(asc(chatMessages.id))
              .limit(200)
          } else {
            rows = (
              await db
                .select()
                .from(chatMessages)
                .orderBy(desc(chatMessages.id))
                .limit(HISTORY)
            ).reverse()
          }
          return Response.json(
            { messages: rows.map(toJson) },
            { headers: noStore },
          )
        } catch (err) {
          console.error('chat read failed', err)
          return Response.json(
            { error: 'Mesajlar yüklenemedi' },
            { status: 500, headers: noStore },
          )
        }
      },
      POST: async ({ request }) => {
        let raw: unknown
        try {
          raw = await request.json()
        } catch {
          return Response.json({ error: 'Geçersiz istek' }, { status: 400 })
        }
        const parsed = postInput.safeParse(raw)
        if (!parsed.success)
          return Response.json(
            { error: 'Takma ad (1-24) ve mesaj (1-500 karakter) gerekli.' },
            { status: 400 },
          )
        const { name, body } = parsed.data
        try {
          // Basit flood koruması: aynı isimle 2 saniyede bir mesaj.
          const [last] = await db
            .select({ createdAt: chatMessages.createdAt })
            .from(chatMessages)
            .where(and(eq(chatMessages.name, name)))
            .orderBy(desc(chatMessages.id))
            .limit(1)
          if (last && Date.now() - last.createdAt.getTime() < 2000) {
            return Response.json(
              { error: 'Biraz yavaş! 2 saniye bekle.' },
              { status: 429 },
            )
          }
          const [row] = await db
            .insert(chatMessages)
            .values({ name, body })
            .returning()
          return Response.json(toJson(row), { status: 201 })
        } catch (err) {
          console.error('chat write failed', err)
          return Response.json(
            { error: 'Mesaj gönderilemedi' },
            { status: 500 },
          )
        }
      },
      DELETE: async ({ request }) => {
        if (!isAdminRequest(request)) return unauthorized()
        const id = Number(new URL(request.url).searchParams.get('id'))
        if (!Number.isInteger(id) || id <= 0)
          return Response.json({ error: 'Geçersiz id' }, { status: 400 })
        await db.delete(chatMessages).where(eq(chatMessages.id, id))
        return Response.json({ ok: true })
      },
    },
  },
})
