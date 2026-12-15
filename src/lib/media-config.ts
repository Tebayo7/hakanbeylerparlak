/** Shared between browser and server. */
export const CHUNK_SIZE = 3 * 1024 * 1024 // 3 MB per upload request

export const GALLERY_KINDS = ['photo', 'video', 'gif'] as const
export type GalleryKind = (typeof GALLERY_KINDS)[number]
export type FileKind = GalleryKind | 'asset'

export const MAX_SIZE: Record<FileKind, number> = {
  photo: 50 * 1024 * 1024,
  video: 500 * 1024 * 1024,
  gif: 50 * 1024 * 1024,
  asset: 20 * 1024 * 1024,
}

export const SETTING_KEYS = [
  'siteTitle',
  'siteSubtitle',
  'welcomeText',
  'bgImage',
  'bgDim',
  'flappyBird',
  'flappyPipe',
  'flappyBg',
  'buddyFace',
] as const
export type SettingKey = (typeof SETTING_KEYS)[number]
export type SiteSettings = Partial<Record<SettingKey, string>>

export const DEFAULT_SETTINGS: Required<
  Pick<SiteSettings, 'siteTitle' | 'siteSubtitle' | 'welcomeText' | 'bgDim'>
> = {
  siteTitle: 'Hakan Beyler Parlak',
  siteSubtitle: 'Arkadaşlar arası resmi mizah merkezi',
  welcomeText:
    'Hoş geldin! Burada en utanç verici fotoğraflar, efsane videolar ve çıkartmalar var. Bir de oyunlar. İyi eğlenceler, kimseye söyleme.',
  bgDim: '45',
}

export type MediaItem = {
  id: string
  kind: FileKind
  title: string
  fileName: string
  mime: string
  size: number
  hasThumb: boolean
  createdAt: string
}

export const mediaUrl = (id: string) => `/api/media/${id}`
export const thumbUrl = (id: string) => `/api/media/${id}?thumb=1`
