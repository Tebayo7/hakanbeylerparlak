import { useRef, useState } from 'react'
import { ImagePlus, Loader2, RotateCcw } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { mediaUrl, type SettingKey } from '@/lib/media-config'
import { saveSettings, uploadAsset } from '@/lib/upload'
import { useSite } from '@/lib/use-site'

/** Owner-only control: pick an image and store it in a site setting. */
export function ImageSlot({
  settingKey,
  label,
  hint,
  maxSide = 1600,
  preview = 'square',
}: {
  settingKey: SettingKey
  label: string
  hint?: string
  maxSide?: number
  preview?: 'square' | 'wide' | 'tall'
}) {
  const { settings, refresh } = useSite()
  const input = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const current = settings[settingKey]

  async function pick(file: File | undefined) {
    if (!file) return
    if (!file.type.startsWith('image/')) {
      toast.error('Lütfen bir resim seç')
      return
    }
    setBusy(true)
    try {
      const id = await uploadAsset(file, maxSide)
      await saveSettings({ [settingKey]: id })
      await refresh()
      toast.success(`${label} güncellendi ✨`)
    } catch (err) {
      toast.error((err as Error).message)
    } finally {
      setBusy(false)
      if (input.current) input.current.value = ''
    }
  }

  async function clear() {
    setBusy(true)
    try {
      await saveSettings({ [settingKey]: null })
      await refresh()
      toast.success('Varsayılana döndü')
    } catch (err) {
      toast.error((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  const aspect =
    preview === 'wide'
      ? 'aspect-video'
      : preview === 'tall'
        ? 'aspect-[2/3]'
        : 'aspect-square'
  return (
    <div className="sticker-sm flex gap-3 bg-card p-3">
      <div
        className={`halftone grid w-24 shrink-0 place-items-center overflow-hidden rounded-lg border-2 border-ink bg-muted ${aspect}`}
      >
        {current ? (
          <img
            src={mediaUrl(current)}
            alt=""
            className="h-full w-full object-cover"
          />
        ) : (
          <span className="px-1 text-center text-xs font-bold text-muted-foreground">
            Varsayılan
          </span>
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div>
          <p className="font-bold leading-tight">{label}</p>
          {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
        </div>
        <input
          ref={input}
          type="file"
          accept="image/*"
          className="sr-only"
          onChange={(e) => void pick(e.target.files?.[0])}
        />
        <div className="mt-auto flex flex-wrap gap-2">
          <Button
            size="sm"
            onClick={() => input.current?.click()}
            disabled={busy}
          >
            {busy ? <Loader2 className="animate-spin" /> : <ImagePlus />}{' '}
            Değiştir
          </Button>
          {current && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => void clear()}
              disabled={busy}
            >
              <RotateCcw /> Sıfırla
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}

export function OwnerPanel({ children }: { children: React.ReactNode }) {
  const { isAdmin } = useSite()
  if (!isAdmin) return null
  return (
    <div className="sticker space-y-3 bg-secondary p-4">
      <p className="font-display text-lg font-extrabold">
        👑 Sadece sen görüyorsun
      </p>
      {children}
    </div>
  )
}
