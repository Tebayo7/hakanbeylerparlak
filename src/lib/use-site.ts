import { useLoaderData, useRouter } from '@tanstack/react-router'
import {
  DEFAULT_SETTINGS,
  mediaUrl,
  type SiteSettings,
} from '@/lib/media-config'

export function useSite() {
  const data = useLoaderData({ from: '__root__' })
  const router = useRouter()
  const settings: SiteSettings = {
    ...DEFAULT_SETTINGS,
    ...(data?.settings ?? {}),
  }
  return {
    settings,
    isAdmin: data?.isAdmin ?? false,
    passwordConfigured: data?.passwordConfigured ?? false,
    refresh: () => router.invalidate(),
  }
}

/** URL for an image stored in a setting (file id), or null when unset. */
export function settingImage(settings: SiteSettings, key: keyof SiteSettings) {
  const id = settings[key]
  return id ? mediaUrl(id) : null
}
