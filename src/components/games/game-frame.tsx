import { Link } from '@tanstack/react-router'
import { ArrowLeft } from 'lucide-react'

export function GameFrame({
  title,
  emoji,
  hint,
  children,
  side,
}: {
  title: string
  emoji: string
  hint: string
  children: React.ReactNode
  side?: React.ReactNode
}) {
  return (
    <div className="mx-auto max-w-content">
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Link
          to="/oyunlar"
          className="sticker-sm press inline-flex items-center gap-1 bg-card px-3 py-1.5 text-sm font-bold"
        >
          <ArrowLeft className="size-4" /> Oyunlar
        </Link>
        <h1 className="rounded-xl bg-card/90 px-3 py-1 font-display text-2xl font-extrabold sm:text-4xl">
          {emoji} {title}
        </h1>
      </div>
      <div className="grid gap-5 lg:grid-cols-[1fr_280px]">
        <div className="min-w-0">{children}</div>
        <aside className="space-y-4">
          <div className="sticker p-4 text-sm">
            <p className="mb-1 font-display text-lg font-extrabold">
              Nasıl oynanır?
            </p>
            <p className="text-muted-foreground">{hint}</p>
          </div>
          {side}
        </aside>
      </div>
    </div>
  )
}
