import { createFileRoute, Link } from '@tanstack/react-router'
import { PageTitle } from '@/components/gallery'
import { GAMES } from '@/lib/games'

export const Route = createFileRoute('/oyunlar/')({
  head: () => ({ meta: [{ title: 'Oyunlar · Hakan Beyler Parlak' }] }),
  component: Games,
})

function Games() {
  return (
    <div className="mx-auto max-w-content">
      <PageTitle
        emoji="🎮"
        title="Oyunlar"
        sub="Rekor kıran ekran görüntüsünü gruba atar."
        color="bg-lime"
      />
      <div className="grid gap-5 md:grid-cols-3">
        {GAMES.map((g, i) => (
          <Link
            key={g.to}
            to={g.to}
            className={`sticker press block overflow-hidden ${i === 1 ? 'md:translate-y-4' : ''}`}
          >
            <div
              className={`halftone grid aspect-[4/3] place-items-center border-b-[3px] border-ink ${g.color}`}
            >
              <span className="wobble text-8xl drop-shadow-[4px_4px_0_rgba(27,21,48,.9)]">
                {g.emoji}
              </span>
            </div>
            <div className="p-4">
              <h2 className="font-display text-2xl font-extrabold">{g.name}</h2>
              <p className="text-sm text-muted-foreground">{g.blurb}</p>
              <span className="mt-3 inline-block rounded-full border-2 border-ink bg-sun px-3 py-1 text-sm font-bold">
                Oyna →
              </span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}
