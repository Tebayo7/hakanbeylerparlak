import { createServerFn } from '@tanstack/react-start'
import { getRequest } from '@tanstack/react-start/server'
import { z } from 'zod'
import { GALLERY_KINDS } from '@/lib/media-config'

export const getSiteState = createServerFn({ method: 'GET' }).handler(
  async () => {
    const { readSettings } = await import('@/lib/server/data')
    const { isAdminRequest, isPasswordConfigured } =
      await import('@/lib/server/auth')
    const request = getRequest()
    return {
      settings: await readSettings(),
      isAdmin: isAdminRequest(request),
      passwordConfigured: isPasswordConfigured(),
    }
  },
)

export const getGallery = createServerFn({ method: 'GET' })
  .validator(z.object({ kind: z.enum(GALLERY_KINDS) }))
  .handler(async ({ data }) => {
    const { listMedia } = await import('@/lib/server/data')
    return listMedia(data.kind)
  })
