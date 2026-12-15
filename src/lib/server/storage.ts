import { getStore } from '@netlify/blobs'

/** All uploaded bytes live here, keyed `<fileId>/<chunkIndex>` and `<fileId>/thumb`. */
export function mediaStore() {
  return getStore({ name: 'media', consistency: 'strong' })
}

export const chunkKey = (id: string, index: number) => `${id}/${index}`
export const thumbKey = (id: string) => `${id}/thumb`
