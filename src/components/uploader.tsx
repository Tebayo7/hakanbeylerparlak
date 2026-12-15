import { useRef, useState } from 'react'
import { UploadCloud } from 'lucide-react'
import { toast } from 'sonner'
import { Progress } from '@/components/ui/progress'
import { MAX_SIZE, type GalleryKind } from '@/lib/media-config'
import { uploadGalleryFile } from '@/lib/upload'

const ACCEPT: Record<GalleryKind, string> = {
  photo: 'image/*',
  video: 'video/*',
  gif: 'image/gif,image/png,image/webp,image/jpeg',
}

const LABEL: Record<GalleryKind, string> = {
  photo: 'fotoğraf',
  video: 'video',
  gif: 'GIF / çıkartma',
}

export function Uploader({
  kind,
  onDone,
}: {
  kind: GalleryKind
  onDone: () => void
}) {
  const input = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState<{
    name: string
    index: number
    total: number
    p: number
  } | null>(null)
  const [drag, setDrag] = useState(false)

  async function handle(list: FileList | null) {
    if (!list?.length || busy) return
    const filesArr = Array.from(list)
    let ok = 0
    for (let i = 0; i < filesArr.length; i++) {
      const f = filesArr[i]
      const isVideo = f.type.startsWith('video/')
      if (
        (kind === 'video') !== isVideo ||
        (!isVideo && !f.type.startsWith('image/'))
      ) {
        toast.error(`${f.name}: bu bölüme uygun değil`)
        continue
      }
      if (f.size > MAX_SIZE[kind]) {
        toast.error(
          `${f.name}: dosya çok büyük (en fazla ${Math.round(MAX_SIZE[kind] / 1024 / 1024)} MB)`,
        )
        continue
      }
      setBusy({ name: f.name, index: i + 1, total: filesArr.length, p: 0 })
      try {
        const title = f.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ')
        await uploadGalleryFile(kind, f, title, (p) =>
          setBusy((b) => (b ? { ...b, p } : b)),
        )
        ok++
      } catch (err) {
        toast.error(`${f.name}: ${(err as Error).message}`)
      }
    }
    setBusy(null)
    if (input.current) input.current.value = ''
    if (ok) {
      toast.success(`${ok} ${LABEL[kind]} yüklendi 🎉`)
      onDone()
    }
  }

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault()
        setDrag(true)
      }}
      onDragLeave={() => setDrag(false)}
      onDrop={(e) => {
        e.preventDefault()
        setDrag(false)
        void handle(e.dataTransfer.files)
      }}
      className={`rounded-2xl border-[3px] border-dashed border-ink p-5 transition-colors ${drag ? 'bg-sun' : 'bg-card/90'}`}
    >
      <input
        ref={input}
        type="file"
        multiple
        accept={ACCEPT[kind]}
        className="sr-only"
        id={`upload-${kind}`}
        onChange={(e) => void handle(e.target.files)}
        disabled={!!busy}
      />
      {busy ? (
        <div className="space-y-2">
          <p className="text-sm font-bold">
            Yükleniyor ({busy.index}/{busy.total}):{' '}
            <span className="font-normal">{busy.name}</span>
          </p>
          <Progress
            value={Math.round(busy.p * 100)}
            className="h-3 border-2 border-ink"
          />
        </div>
      ) : (
        <label
          htmlFor={`upload-${kind}`}
          className="flex cursor-pointer flex-col items-center gap-2 text-center sm:flex-row sm:text-left"
        >
          <UploadCloud className="size-9 shrink-0" />
          <span>
            <span className="block font-display text-lg font-extrabold">
              Yeni {LABEL[kind]} ekle
            </span>
            <span className="text-sm text-muted-foreground">
              Tıkla ya da dosyaları buraya sürükle. Birden fazla seçebilirsin.
            </span>
          </span>
        </label>
      )}
    </div>
  )
}
