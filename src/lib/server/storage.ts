import { env } from 'cloudflare:workers'

export function mediaStore() {
  const bucket = (env as any).BUCKET
  if (!bucket) {
    throw new Error('R2 BUCKET binding eksik')
  }
  return {
    async set(key: string, data: ArrayBuffer | Uint8Array) {
      await bucket.put(key, data)
    },
    async get(key: string) {
      const obj = await bucket.get(key)
      return obj ? await obj.arrayBuffer() : null
    },
    async getMetadata(key: string) {
      return await bucket.head(key)
    },
    async delete(key: string) {
      await bucket.delete(key)
    },
  }
}

export const chunkKey = (id: string, index: number) => `media/${id}/chunk-${index}`
export const thumbKey = (id: string) => `media/${id}/thumb`
