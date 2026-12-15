import { drizzle } from 'drizzle-orm/d1'
import { env } from 'cloudflare:workers'
import * as schema from './schema'

export const db = new Proxy({} as any, {
  get(_, p) {
    return (drizzle((env as any).DB, { schema }) as any)[p]
  },
})
