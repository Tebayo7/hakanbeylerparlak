import { useState } from 'react'
import { useRouter } from '@tanstack/react-router'
import { ChevronLeft, ChevronRight, Download, Play, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog'
import { Uploader } from '@/components/uploader'
import {
  mediaUrl,
  thumbUrl,
  type GalleryKind,
  type MediaItem,
} from '@/lib/media-config'
import { deleteMedia, downloadMedia } from '@/lib/upload'
import { useSite } from '@/lib/use-site'

const EMPTY: Record<GalleryKind, { emoji: string; text: string }> = {
  photo: {
    emoji: '📸',
    text: 'Henüz fotoğraf yok. Hakan Bey arşivi karıştırıyor…',
  },
  video: { emoji: '🎬', text: 'Henüz video yok. Efsane anlar yolda.' },
  gif: {
    emoji: '🤪',
    text: 'Henüz çıkartma yok. Yakında WhatsApp gruplarını sallayacak.',
  },
}

function prettySize(n: number) {
  return n > 1024 * 1024
    ? `${(n / 1024 / 1024).toFixed(1)} MB`
    : `${Math.max(1, Math.round(n / 1024))} KB`
}

export function DownloadButton({
  item,
  compact,
}: {
  item: MediaItem
  compact?: boolean
}) {
  const [p, setP] = useState<number | null>(null)
  return (
    <Button
      size={compact ? 'icon-sm' : 'default'}
      aria-label={`${item.title || item.fileName} indir`}
      disabled={p !== null}
      onClick={async (e) => {
        e.stopPropagation()
        setP(0)
        try {
          await downloadMedia(item.id, item.fileName, item.size, setP)
        } catch {
          toast.error('İndirme başarısız oldu, tekrar dene.')
        } finally {
          setP(null)
        }
      }}
    >
      <Download />
      {!compact && (p !== null ? `%${Math.round(p * 100)}` : 'İndir')}
    </Button>
  )
}

export function Gallery({
  kind,
  items,
}: {
  kind: GalleryKind
  items: MediaItem[]
}) {
  const { isAdmin } = useSite()
  const router = useRouter()
  const [openIndex, setOpenIndex] = useState<number | null>(null)
  const current = openIndex !== null ? items[openIndex] : null

  async function remove(item: MediaItem) {
    if (!confirm(`"${item.title || item.fileName}" silinsin mi?`)) return
    try {
      await deleteMedia(item.id)
      toast.success('Silindi. Delil ortadan kalktı 🫣')
      setOpenIndex(null)
      await router.invalidate()
    } catch (err) {
      toast.error((err as Error).message)
    }
  }

  const step = (d: number) =>
    setOpenIndex((i) =>
      i === null ? i : (i + d + items.length) % items.length,
    )

  return (
    <div className="space-y-6">
      {isAdmin && (
        <Uploader kind={kind} onDone={() => void router.invalidate()} />
      )}

      {items.length === 0 ? (
        <div className="sticker grid place-items-center gap-2 px-6 py-16 text-center">
          <span className="text-6xl">{EMPTY[kind].emoji}</span>
          <p className="max-w-md font-medium">{EMPTY[kind].text}</p>
        </div>
      ) : (
        <ul
          className={
            kind === 'gif'
              ? 'grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5'
              : 'grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4'
          }
        >
          {items.map((item, i) => (
            <li
              key={item.id}
              className={
                i % 3 === 1 ? 'rotate-1' : i % 3 === 2 ? '-rotate-1' : ''
              }
            >
              <div className="sticker press group relative overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenIndex(i)}
                  className={`block w-full ${kind === 'gif' ? 'halftone aspect-square bg-muted p-2' : 'aspect-[4/5] bg-muted'}`}
                  aria-label={`${item.title || item.fileName} aç`}
                >
                  {kind === 'video' ? (
                    <span className="relative block h-full w-full">
                      {item.hasThumb ? (
                        <img
                          src={thumbUrl(item.id)}
                          alt=""
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <span className="grid h-full w-full place-items-center bg-sky text-5xl">
                          🎬
                        </span>
                      )}
                      <span className="absolute inset-0 grid place-items-center">
                        <span className="grid size-14 place-items-center rounded-full border-[3px] border-ink bg-sun">
                          <Play className="size-6 fill-current" />
                        </span>
                      </span>
                    </span>
                  ) : (
                    <img
                      src={
                        kind === 'photo' && item.hasThumb
                          ? thumbUrl(item.id)
                          : mediaUrl(item.id)
                      }
                      alt={item.title}
                      loading="lazy"
                      className={`h-full w-full ${kind === 'gif' ? 'object-contain' : 'object-cover'}`}
                    />
                  )}
                </button>
                <div className="flex items-center gap-2 border-t-[3px] border-ink bg-card px-3 py-2">
                  <p className="min-w-0 flex-1 truncate text-sm font-bold">
                    {item.title || item.fileName}
                  </p>
                  <DownloadButton item={item} compact />
                  {isAdmin && (
                    <Button
                      variant="destructive"
                      size="icon-sm"
                      aria-label="Sil"
                      onClick={() => void remove(item)}
                    >
                      <Trash2 />
                    </Button>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Dialog open={!!current} onOpenChange={(o) => !o && setOpenIndex(null)}>
        <DialogContent className="max-w-[min(96vw,1100px)] border-[3px] border-ink bg-card p-3 sm:max-w-[min(96vw,1100px)] sm:p-4">
          {current && (
            <>
              <DialogTitle className="pr-8 font-display text-xl">
                {current.title || current.fileName}
              </DialogTitle>
              <DialogDescription>
                {prettySize(current.size)} ·{' '}
                {new Date(current.createdAt).toLocaleDateString('tr-TR')}
              </DialogDescription>
              <div className="relative grid max-h-[70vh] place-items-center overflow-hidden rounded-xl border-2 border-ink bg-ink">
                {current.kind === 'video' ? (
                  <video
                    key={current.id}
                    src={mediaUrl(current.id)}
                    controls
                    autoPlay
                    playsInline
                    poster={current.hasThumb ? thumbUrl(current.id) : undefined}
                    className="max-h-[70vh] w-full"
                  />
                ) : (
                  <img
                    src={mediaUrl(current.id)}
                    alt={current.title}
                    className="max-h-[70vh] w-auto object-contain"
                  />
                )}
                {items.length > 1 && (
                  <>
                    <Button
                      variant="outline"
                      size="icon"
                      className="absolute left-2 top-1/2 -translate-y-1/2"
                      onClick={() => step(-1)}
                      aria-label="Önceki"
                    >
                      <ChevronLeft />
                    </Button>
                    <Button
                      variant="outline"
                      size="icon"
                      className="absolute right-2 top-1/2 -translate-y-1/2"
                      onClick={() => step(1)}
                      aria-label="Sonraki"
                    >
                      <ChevronRight />
                    </Button>
                  </>
                )}
              </div>
              <div className="flex flex-wrap justify-end gap-2">
                {isAdmin && (
                  <Button
                    variant="destructive"
                    onClick={() => void remove(current)}
                  >
                    <Trash2 /> Sil
                  </Button>
                )}
                <DownloadButton item={current} />
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}

export function PageTitle({
  emoji,
  title,
  sub,
  color,
}: {
  emoji: string
  title: string
  sub: string
  color: string
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end gap-4">
      <span
        className={`wobble grid size-16 place-items-center rounded-2xl border-[3px] border-ink text-4xl shadow-[4px_4px_0_0_var(--ink)] ${color}`}
      >
        {emoji}
      </span>
      <div className="rounded-2xl bg-card/90 px-4 py-2 backdrop-blur">
        <h1 className="font-display text-3xl font-extrabold sm:text-5xl">
          {title}
        </h1>
        <p className="text-muted-foreground">{sub}</p>
      </div>
    </div>
  )
}
