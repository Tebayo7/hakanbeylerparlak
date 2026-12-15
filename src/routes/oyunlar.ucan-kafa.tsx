import { createFileRoute } from '@tanstack/react-router'
import { FlyingHeadGame } from '@/components/games/flying-head'
import { GameFrame } from '@/components/games/game-frame'
import { ImageSlot, OwnerPanel } from '@/components/image-slot'
import { settingImage, useSite } from '@/lib/use-site'

export const Route = createFileRoute('/oyunlar/ucan-kafa')({
  head: () => ({ meta: [{ title: 'Uçan Kafa · Hakan Beyler Parlak' }] }),
  component: Page,
})

function Page() {
  const { settings } = useSite()
  return (
    <GameFrame
      title="Uçan Kafa"
      emoji="🪽"
      hint="Ekrana dokun, tıkla ya da boşluk tuşuna bas: kafa zıplar. Boruların arasından geç, her boru 1 puan."
      side={
        <OwnerPanel>
          <ImageSlot
            settingKey="flappyBird"
            label="Uçan karakter"
            hint="Bir arkadaşın yüzü harika olur."
            maxSide={256}
          />
          <ImageSlot
            settingKey="flappyPipe"
            label="Boru resmi"
            hint="Borunun boyuna esnetilir."
            maxSide={600}
            preview="tall"
          />
          <ImageSlot
            settingKey="flappyBg"
            label="Oyun arka planı"
            maxSide={1200}
            preview="tall"
          />
        </OwnerPanel>
      }
    >
      <FlyingHeadGame
        heroSrc={settingImage(settings, 'flappyBird')}
        pipeSrc={settingImage(settings, 'flappyPipe')}
        bgSrc={settingImage(settings, 'flappyBg')}
      />
    </GameFrame>
  )
}
