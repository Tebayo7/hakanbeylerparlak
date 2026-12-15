import { createFileRoute } from '@tanstack/react-router'
import { BlockRainGame } from '@/components/games/block-rain'
import { GameFrame } from '@/components/games/game-frame'

export const Route = createFileRoute('/oyunlar/blok-yagmuru')({
  head: () => ({ meta: [{ title: 'Blok Yağmuru · Hakan Beyler Parlak' }] }),
  component: Page,
})

function Page() {
  return (
    <GameFrame
      title="Blok Yağmuru"
      emoji="🧱"
      hint="← → ile kaydır, ↑ ile çevir, ↓ ile hızlandır, boşluk ile direkt bırak, P ile duraklat. Telefonda: kaydır, dokun (çevir), yukarı fırlat (bırak) ya da alttaki tuşları kullan."
    >
      <BlockRainGame />
    </GameFrame>
  )
}
