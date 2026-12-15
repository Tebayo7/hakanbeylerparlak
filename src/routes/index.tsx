import { createFileRoute, Link } from '@tanstack/react-router'
import { NAV } from '@/components/site-shell'
import { GAMES } from '@/lib/games'
import { thumbUrl, mediaUrl } from '@/lib/media-config'
import { getGallery } from '@/lib/site.functions'
import { useSite } from '@/lib/use-site'

export const Route = createFileRoute('/')({
  loader: async () => {
    const [photos, gifs] = await Promise.all([
      getGallery({ data: { kind: 'photo' } }),
      getGallery({ data: { kind: 'gif' } }),
    ])
    return {
      photos: photos.slice(0, 6),
      gifs: gifs.slice(0, 8),
      photoCount: photos.length,
    }
  },
  component: Home,
})

const BLURBS: Record<string, string> = {
  '/fotograflar': 'Arşivden sızan kareler',
  '/videolar': 'Efsane anların kaydı',
  '/cikartmalar': 'Gruplarda kullanmalık',
  '/oyunlar': '3 oyun, sonsuz rekabet',
  '/sohbet': 'Herkesle canlı muhabbet',
}

function Home() {
  const { settings } = useSite()
  const { photos, gifs } = Route.useLoaderData()

  return (
    <div className="mx-auto max-w-content space-y-12">
      <section className="relative grid gap-6 pt-4 md:grid-cols-[1.4fr_1fr] md:items-center">
        <div className="sticker relative bg-card/95 p-6 sm:p-10">
          <span className="absolute -top-5 left-6 rotate-[-4deg] rounded-full border-[3px] border-ink bg-bubble px-4 py-1 text-sm font-bold text-white shadow-[3px_3px_0_0_var(--ink)]">
            Resmi site · Giriş serbest
          </span>
          <h1 className="font-display text-5xl font-extrabold leading-[0.95] sm:text-7xl">
            {settings.siteTitle}
          </h1>
          <p className="mt-3 inline-block -rotate-1 bg-sun px-2 font-display text-xl font-bold sm:text-2xl">
            {settings.siteSubtitle}
          </p>
          <p className="mt-5 max-w-reading whitespace-pre-line text-lg text-muted-foreground">
            {settings.welcomeText}
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              to="/oyunlar"
              className="sticker-sm press bg-lime px-5 py-3 font-display text-lg font-extrabold"
            >
              🎮 Oyunlara git
            </Link>
            <Link
              to="/fotograflar"
              className="sticker-sm press bg-card px-5 py-3 font-display text-lg font-extrabold"
            >
              📸 Fotoğraflar
            </Link>
          </div>
        </div>

        <div className="relative hidden h-80 md:block" aria-hidden>
          {photos.length > 0 ? (
            photos.slice(0, 3).map((p, i) => (
              <img
                key={p.id}
                src={p.hasThumb ? thumbUrl(p.id) : mediaUrl(p.id)}
                alt=""
                className="sticker absolute h-56 w-44 object-cover"
                style={{
                  left: `${8 + i * 26}%`,
                  top: `${i === 1 ? 0 : 18}%`,
                  transform: `rotate(${[-8, 4, 10][i]}deg)`,
                  zIndex: i === 1 ? 2 : 1,
                }}
              />
            ))
          ) : (
            <div className="grid h-full place-items-center">
              <span className="wobble grid size-60 place-items-center rounded-full border-[3px] border-ink bg-sun text-[7rem] shadow-[6px_6px_0_0_var(--ink)]">
                😎
              </span>
            </div>
          )}
        </div>
      </section>

      <section aria-labelledby="sections">
        <h2 id="sections" className="sr-only">
          Bölümler
        </h2>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-5">
          {NAV.map((n, i) => (
            <Link
              key={n.to}
              to={n.to}
              className={`sticker press flex flex-col gap-2 p-5 ${n.color} ${i % 2 ? 'rotate-1' : '-rotate-1'}`}
            >
              <n.icon className="size-9" />
              <span className="font-display text-xl font-extrabold leading-tight sm:text-2xl">
                {n.label}
              </span>
              <span className="text-sm font-medium">{BLURBS[n.to]}</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex items-end justify-between gap-3">
          <h2 className="rounded-xl bg-card/90 px-3 py-1 font-display text-3xl font-extrabold">
            Oyun salonu
          </h2>
          <Link
            to="/oyunlar"
            className="rounded-lg bg-card/90 px-2 py-1 font-bold underline-offset-4 hover:underline"
          >
            Hepsi →
          </Link>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          {GAMES.map((g) => (
            <Link
              key={g.to}
              to={g.to}
              className="sticker press flex items-center gap-4 p-4"
            >
              <span
                className={`grid size-16 shrink-0 place-items-center rounded-xl border-[3px] border-ink text-4xl ${g.color}`}
              >
                {g.emoji}
              </span>
              <span>
                <span className="block font-display text-xl font-extrabold">
                  {g.name}
                </span>
                <span className="text-sm text-muted-foreground">
                  Hemen oyna
                </span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      {gifs.length > 0 && (
        <section className="space-y-4">
          <h2 className="inline-block rounded-xl bg-card/90 px-3 py-1 font-display text-3xl font-extrabold">
            Son çıkartmalar
          </h2>
          <div className="flex gap-4 overflow-x-auto pb-3">
            {gifs.map((g, i) => (
              <Link
                key={g.id}
                to="/cikartmalar"
                className="sticker press halftone grid size-32 shrink-0 place-items-center bg-card p-2"
                style={{ transform: `rotate(${(i % 3) * 3 - 3}deg)` }}
              >
                <img
                  src={mediaUrl(g.id)}
                  alt={g.title}
                  loading="lazy"
                  className="max-h-full max-w-full object-contain"
                />
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
