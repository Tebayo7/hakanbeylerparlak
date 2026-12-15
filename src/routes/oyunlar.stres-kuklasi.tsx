import { createFileRoute } from '@tanstack/react-router'
import { GameFrame } from '@/components/games/game-frame'
import { StressDollGame } from '@/components/games/stress-doll'
import { ImageSlot, OwnerPanel } from '@/components/image-slot'
import { settingImage, useSite } from '@/lib/use-site'

export const Route = createFileRoute('/oyunlar/stres-kuklasi')({
  head: () => ({ meta: [{ title: 'Stres Kuklası · Hakan Beyler Parlak' }] }),
  component: Page,
})

function Page() {
  const { settings } = useSite()
  return (
    <GameFrame
      title="Stres Kuklası"
      emoji="🥊"
      hint="Alttan bir alet seç, kuklaya tıkla ya da dokun. Kuklayı tutup sürükleyip bırakırsan fırlar. Domatesler yapışır, Temizle ile silinir."
      side={
        <OwnerPanel>
          <ImageSlot
            settingKey="buddyFace"
            label="Kuklanın yüzü"
            hint="Yüz ortada olacak şekilde kare bir fotoğraf en iyisi."
            maxSide={512}
          />
        </OwnerPanel>
      }
    >
      <StressDollGame faceSrc={settingImage(settings, 'buddyFace')} />
    </GameFrame>
  )
}
