import { Link } from '@tanstack/react-router'
import { useState } from 'react'
import {
  Crown,
  Gamepad2,
  Image,
  Menu,
  MessageCircle,
  Smile,
  Video,
} from 'lucide-react'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { settingImage, useSite } from '@/lib/use-site'

export const NAV = [
  { to: '/fotograflar', label: 'Fotoğraflar', icon: Image, color: 'bg-sun' },
  { to: '/videolar', label: 'Videolar', icon: Video, color: 'bg-sky' },
  {
    to: '/cikartmalar',
    label: 'GIF & Çıkartmalar',
    icon: Smile,
    color: 'bg-bubble',
  },
  { to: '/oyunlar', label: 'Oyunlar', icon: Gamepad2, color: 'bg-lime' },
  { to: '/sohbet', label: 'Sohbet', icon: MessageCircle, color: 'bg-sky' },
] as const

export function SiteShell({ children }: { children: React.ReactNode }) {
  const { settings, isAdmin } = useSite()
  const bg = settingImage(settings, 'bgImage')
  const dim = Math.min(90, Math.max(0, Number(settings.bgDim ?? 45))) / 100
  const [open, setOpen] = useState(false)

  return (
    <div className="relative min-h-screen">
      <div aria-hidden className="fixed inset-0 -z-10 bg-background">
        {bg ? (
          <>
            <img src={bg} alt="" className="h-full w-full object-cover" />
            <div
              className="absolute inset-0"
              style={{ background: `rgba(10,8,25,${dim})` }}
            />
          </>
        ) : (
          <div className="halftone h-full w-full opacity-70" />
        )}
      </div>

      <header className="sticky top-0 z-40 px-3 pt-3 sm:px-6">
        <div className="sticker mx-auto flex max-w-content items-center gap-3 px-3 py-2 sm:px-4">
          <Link
            to="/"
            className="flex min-w-0 items-center gap-2"
            aria-label="Ana sayfa"
          >
            <span className="wobble grid size-10 shrink-0 place-items-center rounded-full border-[3px] border-ink bg-sun text-xl font-black">
              ✦
            </span>
            <span className="truncate font-display text-lg font-extrabold leading-none sm:text-xl">
              {settings.siteTitle}
            </span>
          </Link>
          <nav
            className="ml-auto hidden items-center gap-1 lg:flex"
            aria-label="Bölümler"
          >
            {NAV.map((n) => (
              <Link
                key={n.to}
                to={n.to}
                className="rounded-xl border-2 border-transparent px-3 py-1.5 text-sm font-bold hover:border-ink"
                activeProps={{ className: `${n.color} !border-ink` }}
              >
                {n.label}
              </Link>
            ))}
          </nav>
          {isAdmin && (
            <Link
              to="/yonetim"
              className="hidden items-center gap-1 rounded-full border-2 border-ink bg-bubble px-3 py-1 text-xs font-bold text-white sm:flex"
            >
              <Crown className="size-3.5" /> Patron modu
            </Link>
          )}
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button
                variant="outline"
                size="icon"
                className="ml-auto lg:hidden"
                aria-label="Menüyü aç"
              >
                <Menu />
              </Button>
            </SheetTrigger>
            <SheetContent
              side="right"
              className="border-l-[3px] border-ink bg-background p-6"
            >
              <SheetTitle className="font-display text-2xl">
                Nereye gidiyoruz?
              </SheetTitle>
              <SheetDescription>Bir bölüm seç.</SheetDescription>
              <div className="mt-4 grid gap-3">
                <Link
                  to="/"
                  onClick={() => setOpen(false)}
                  className="sticker-sm bg-card px-4 py-3 font-bold"
                >
                  Ana Sayfa
                </Link>
                {NAV.map((n) => (
                  <Link
                    key={n.to}
                    to={n.to}
                    onClick={() => setOpen(false)}
                    className={`sticker-sm flex items-center gap-2 px-4 py-3 font-bold ${n.color}`}
                  >
                    <n.icon className="size-5" /> {n.label}
                  </Link>
                ))}
                {isAdmin && (
                  <Link
                    to="/yonetim"
                    onClick={() => setOpen(false)}
                    className="sticker-sm bg-ink px-4 py-3 font-bold text-white"
                  >
                    👑 Yönetim paneli
                  </Link>
                )}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </header>

      <main className="px-3 pb-16 pt-6 sm:px-6">{children}</main>

      <footer className="px-3 pb-6 sm:px-6">
        <div className="mx-auto flex max-w-content flex-wrap items-center justify-between gap-2 rounded-xl bg-card/85 px-4 py-3 text-sm backdrop-blur">
          <span className="font-medium">
            © {settings.siteTitle} · Tüm hakları Hakan Bey'e aittir. Şikâyetler
            dikkate alınmaz.
          </span>
          <Link
            to="/yonetim"
            className="text-muted-foreground underline-offset-4 hover:underline"
          >
            {isAdmin ? 'Yönetim paneli' : 'Site sahibi girişi'}
          </Link>
        </div>
      </footer>
    </div>
  )
}
