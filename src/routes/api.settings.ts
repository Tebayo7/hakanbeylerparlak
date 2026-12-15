import { createFileRoute } from '@tanstack/react-router'
import { sql } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '../../db/index.js'
import { settings } from '../../db/schema.js'
import { isAdminRequest, unauthorized } from '@/lib/server/auth'
import { readSettings } from '@/lib/server/data'
import { SETTING_KEYS } from '@/lib/media-config'

const input = z.partialRecord(
  z.enum(SETTING_KEYS),
  z.string().max(2000).nullable(),
)

export const Route = createFileRoute('/api/settings')({
  server: {
    handlers: {
      GET: async () => Response.json(await readSettings()),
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
          return Response.json({ error: 'Geçersiz ayar' }, { status: 400 })
        for (const [key, value] of Object.entries(parsed.data)) {
          if (value === null) {
            await db.delete(settings).where(sql`${settings.key} = ${key}`)
          } else {
            await db
              .insert(settings)
              .values({ key, value })
              .onConflictDoUpdate({
                target: settings.key,
                set: { value, updatedAt: new Date() },
              })
          }
        }
        return Response.json(await readSettings())
      },
    },
  },
})
