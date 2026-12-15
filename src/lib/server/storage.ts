import { env } from 'cloudflare:workers'

export function mediaStore() {
  const b = (env as any).BUCKET
  return {
    set: (k: string, d: any) => b.put(k, d),
    get: async (k: string) => {
      const o = await b.get(k)
      return o ? o.arrayBuffer() : null
    },
    getMetadata: (k: string) => b.head(k),
    delete: (k: string) => b.delete(k),
  }
}

export const chunkKey = (id: string, i: number) => `media/${id}/chunk-${i}`
export const thumbKey = (id: string) => `media/${id}/thumb`
