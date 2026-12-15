import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import {
  checkPassword,
  clearedSessionCookie,
  createSessionToken,
  isPasswordConfigured,
  sessionCookie,
} from '@/lib/server/auth'

const input = z.object({ password: z.string().min(1).max(200) })

export const Route = createFileRoute('/api/login')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        if (!isPasswordConfigured()) {
          return Response.json(
            { error: 'Yönetici şifresi henüz ayarlanmamış.' },
            { status: 503 },
          )
        }
        let body: unknown
        try {
          body = await request.json()
        } catch {
          return Response.json({ error: 'Geçersiz istek' }, { status: 400 })
        }
        const parsed = input.safeParse(body)
        if (!parsed.success || !checkPassword(parsed.data.password)) {
          await new Promise((r) => setTimeout(r, 600))
          return Response.json(
            { error: 'Şifre yanlış. Sen Hakan değilsin galiba 🤨' },
            { status: 401 },
          )
        }
        return Response.json(
          { ok: true },
          { headers: { 'Set-Cookie': sessionCookie(createSessionToken()) } },
        )
      },
      DELETE: () =>
        Response.json(
          { ok: true },
          { headers: { 'Set-Cookie': clearedSessionCookie() } },
        ),
    },
  },
})
