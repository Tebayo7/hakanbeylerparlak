import { useEffect, useRef, useState } from 'react'
import { Volume2, VolumeX } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { blip, drawCover, useCanvasImage, type LoadedImage } from './use-image'

const W = 420
const H = 640
const GROUND = 70
const GAP = 175
const PIPE_W = 76
const SPACING = 240
const SPEED = 165
const GRAVITY = 1500
const FLAP = -470
const R = 20

type Pipe = { x: number; gapY: number; passed: boolean }
type Phase = 'ready' | 'playing' | 'over'

function drawDefaultHero(ctx: CanvasRenderingContext2D, t: number) {
  // Original mascot: a shiny bald head with shades and a moustache.
  ctx.fillStyle = '#ffcf9e'
  ctx.strokeStyle = '#1b1530'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.arc(0, 0, R + 4, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()
  ctx.fillStyle = 'rgba(255,255,255,.7)'
  ctx.beginPath()
  ctx.ellipse(-8, -14, 7, 4, -0.5, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#1b1530'
  ctx.fillRect(-16, -5, 13, 8)
  ctx.fillRect(3, -5, 13, 8)
  ctx.fillRect(-4, -3, 8, 3)
  ctx.beginPath()
  ctx.moveTo(-11, 9)
  ctx.quadraticCurveTo(0, 4, 11, 9)
  ctx.quadraticCurveTo(0, 14, -11, 9)
  ctx.fill()
  // flapping little wings
  const wing = Math.sin(t * 25) * 6
  ctx.fillStyle = '#ffffff'
  ctx.beginPath()
  ctx.ellipse(
    -R - 4,
    4 + wing * 0.3,
    10,
    5 + Math.abs(wing) * 0.4,
    -0.6,
    0,
    Math.PI * 2,
  )
  ctx.fill()
  ctx.stroke()
}

function drawPipe(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  h: number,
  flip: boolean,
  img: LoadedImage | null,
) {
  if (h <= 0) return
  if (img) {
    ctx.save()
    if (flip) {
      ctx.translate(x, y + h)
      ctx.scale(1, -1)
      ctx.drawImage(img.img, 0, 0, PIPE_W, h)
    } else {
      ctx.drawImage(img.img, x, y, PIPE_W, h)
    }
    ctx.restore()
    ctx.strokeStyle = '#1b1530'
    ctx.lineWidth = 3
    ctx.strokeRect(x, y, PIPE_W, h)
    return
  }
  const grad = ctx.createLinearGradient(x, 0, x + PIPE_W, 0)
  grad.addColorStop(0, '#3fae49')
  grad.addColorStop(0.45, '#8ee26b')
  grad.addColorStop(1, '#2f8a3a')
  ctx.fillStyle = grad
  ctx.strokeStyle = '#1b1530'
  ctx.lineWidth = 3
  ctx.fillRect(x + 4, y, PIPE_W - 8, h)
  ctx.strokeRect(x + 4, y, PIPE_W - 8, h)
  const capY = flip ? y + h - 26 : y
  ctx.fillRect(x - 3, capY, PIPE_W + 6, 26)
  ctx.strokeRect(x - 3, capY, PIPE_W + 6, 26)
}

export function FlyingHeadGame({
  heroSrc,
  pipeSrc,
  bgSrc,
}: {
  heroSrc: string | null
  pipeSrc: string | null
  bgSrc: string | null
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const hero = useCanvasImage(heroSrc)
  const pipe = useCanvasImage(pipeSrc)
  const bg = useCanvasImage(bgSrc)
  const imgs = useRef({ hero, pipe, bg })
  useEffect(() => {
    imgs.current = { hero, pipe, bg }
  }, [hero, pipe, bg])
  const [score, setScore] = useState(0)
  const [best, setBest] = useState(0)
  const [phase, setPhase] = useState<Phase>('ready')
  const [muted, setMuted] = useState(false)
  const mutedRef = useRef(muted)
  useEffect(() => {
    mutedRef.current = muted
  }, [muted])

  const game = useRef({
    phase: 'ready' as Phase,
    y: H / 2 - 40,
    vy: 0,
    pipes: [] as Pipe[],
    score: 0,
    groundX: 0,
    t: 0,
    deadAt: 0,
  })

  useEffect(() => {
    const saved = Number(localStorage.getItem('ucan-kafa-best') ?? 0)
    // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage is only readable after hydration
    if (saved) setBest(saved)
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current!
    const ctx = canvas.getContext('2d')!
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    canvas.width = W * dpr
    canvas.height = H * dpr
    ctx.scale(dpr, dpr)

    const g = game.current
    const reset = () => {
      g.y = H / 2 - 40
      g.vy = 0
      g.pipes = []
      g.score = 0
      setScore(0)
    }
    const randomGap = () =>
      110 + Math.random() * (H - GROUND - 220 - GAP / 2) + GAP / 2 - 20

    const flap = () => {
      if (g.phase === 'over') {
        if (performance.now() - g.deadAt < 450) return
        reset()
        g.phase = 'ready'
        setPhase('ready')
        return
      }
      if (g.phase === 'ready') {
        g.phase = 'playing'
        setPhase('playing')
        g.pipes = [{ x: W + 60, gapY: randomGap(), passed: false }]
      }
      g.vy = FLAP
      blip('flap', mutedRef.current)
    }

    const die = () => {
      if (g.phase !== 'playing') return
      g.phase = 'over'
      g.deadAt = performance.now()
      setPhase('over')
      blip('hit', mutedRef.current)
      setBest((b) => {
        const nb = Math.max(b, g.score)
        localStorage.setItem('ucan-kafa-best', String(nb))
        return nb
      })
    }

    const onPointer = (e: PointerEvent) => {
      e.preventDefault()
      flap()
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        if (
          document.activeElement &&
          document.activeElement !== document.body &&
          document.activeElement !== canvas
        )
          return
        e.preventDefault()
        flap()
      }
    }
    canvas.addEventListener('pointerdown', onPointer)
    window.addEventListener('keydown', onKey)

    let last = performance.now()
    let raf = 0
    const loop = (now: number) => {
      const dt = Math.min(0.033, (now - last) / 1000)
      last = now
      g.t += dt
      const { hero, pipe, bg } = imgs.current

      if (g.phase === 'playing') {
        g.vy += GRAVITY * dt
        g.y += g.vy * dt
        for (const p of g.pipes) p.x -= SPEED * dt
        const lastPipe = g.pipes[g.pipes.length - 1]
        if (lastPipe && lastPipe.x < W - SPACING)
          g.pipes.push({
            x: lastPipe.x + SPACING,
            gapY: randomGap(),
            passed: false,
          })
        g.pipes = g.pipes.filter((p) => p.x > -PIPE_W - 10)
        const bx = W * 0.3
        for (const p of g.pipes) {
          if (!p.passed && p.x + PIPE_W < bx) {
            p.passed = true
            g.score++
            setScore(g.score)
            blip('point', mutedRef.current)
          }
          const inX = bx + R - 4 > p.x && bx - R + 4 < p.x + PIPE_W
          const inGap =
            g.y - R + 4 > p.gapY - GAP / 2 && g.y + R - 4 < p.gapY + GAP / 2
          if (inX && !inGap) die()
        }
        if (g.y + R > H - GROUND) {
          g.y = H - GROUND - R
          die()
        }
        if (g.y < -40) g.y = -40
      } else if (g.phase === 'ready') {
        g.y = H / 2 - 40 + Math.sin(g.t * 3) * 10
      } else if (g.y + R < H - GROUND) {
        g.vy += GRAVITY * dt
        g.y = Math.min(H - GROUND - R, g.y + g.vy * dt)
      }
      if (g.phase !== 'over') g.groundX = (g.groundX - SPEED * dt) % 40

      // background
      if (bg) drawCover(ctx, bg.img, 0, 0, W, H - GROUND)
      else {
        const sky = ctx.createLinearGradient(0, 0, 0, H)
        sky.addColorStop(0, '#7fd3ff')
        sky.addColorStop(1, '#fff1b8')
        ctx.fillStyle = sky
        ctx.fillRect(0, 0, W, H - GROUND)
        ctx.fillStyle = 'rgba(255,255,255,.85)'
        for (let i = 0; i < 4; i++) {
          const cx =
            ((((i * 140 - g.t * 18) % (W + 140)) + W + 140) % (W + 140)) - 70
          const cy = 80 + i * 55
          ctx.beginPath()
          ctx.arc(cx, cy, 22, 0, Math.PI * 2)
          ctx.arc(cx + 24, cy - 8, 26, 0, Math.PI * 2)
          ctx.arc(cx + 50, cy, 20, 0, Math.PI * 2)
          ctx.fill()
        }
      }

      for (const p of g.pipes) {
        drawPipe(ctx, p.x, 0, p.gapY - GAP / 2, true, pipe)
        drawPipe(
          ctx,
          p.x,
          p.gapY + GAP / 2,
          H - GROUND - (p.gapY + GAP / 2),
          false,
          pipe,
        )
      }

      // ground
      ctx.fillStyle = '#e9c46a'
      ctx.fillRect(0, H - GROUND, W, GROUND)
      ctx.fillStyle = '#d4a63a'
      for (let x = g.groundX; x < W; x += 40) {
        ctx.beginPath()
        ctx.moveTo(x, H - GROUND + 14)
        ctx.lineTo(x + 20, H - GROUND + 14)
        ctx.lineTo(x + 10, H - GROUND + 26)
        ctx.fill()
      }
      ctx.fillStyle = '#1b1530'
      ctx.fillRect(0, H - GROUND, W, 4)

      // hero
      ctx.save()
      ctx.translate(W * 0.3, g.y)
      const angle =
        g.phase === 'ready' ? 0 : Math.max(-0.45, Math.min(1.3, g.vy / 600))
      ctx.rotate(angle)
      if (hero) {
        const size = (R + 6) * 2
        if (hero.transparent) {
          const ratio = hero.img.naturalWidth / hero.img.naturalHeight
          const w = ratio >= 1 ? size : size * ratio
          const h = ratio >= 1 ? size / ratio : size
          ctx.drawImage(hero.img, -w / 2, -h / 2, w, h)
        } else {
          ctx.beginPath()
          ctx.arc(0, 0, R + 6, 0, Math.PI * 2)
          ctx.save()
          ctx.clip()
          drawCover(ctx, hero.img, -R - 6, -R - 6, size, size)
          ctx.restore()
          ctx.strokeStyle = '#1b1530'
          ctx.lineWidth = 3
          ctx.stroke()
        }
      } else drawDefaultHero(ctx, g.t)
      ctx.restore()

      // score
      if (g.phase !== 'ready') {
        ctx.font = '900 56px "Bricolage Grotesque", sans-serif'
        ctx.textAlign = 'center'
        ctx.lineWidth = 8
        ctx.strokeStyle = '#1b1530'
        ctx.fillStyle = '#ffffff'
        ctx.strokeText(String(g.score), W / 2, 80)
        ctx.fillText(String(g.score), W / 2, 80)
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(raf)
      canvas.removeEventListener('pointerdown', onPointer)
      window.removeEventListener('keydown', onKey)
    }
  }, [])

  return (
    <div className="relative mx-auto w-full max-w-[420px]">
      <canvas
        ref={canvasRef}
        tabIndex={0}
        aria-label="Uçan Kafa oyun alanı. Zıplamak için dokun ya da boşluk tuşuna bas."
        className="sticker block aspect-[420/640] w-full touch-none select-none overflow-hidden"
      />
      <Button
        variant="outline"
        size="icon-sm"
        className="absolute right-3 top-3"
        onClick={() => setMuted((m) => !m)}
        aria-label={muted ? 'Sesi aç' : 'Sesi kapat'}
      >
        {muted ? <VolumeX /> : <Volume2 />}
      </Button>
      {phase !== 'playing' && (
        <div className="pointer-events-none absolute inset-x-0 top-[18%] flex flex-col items-center gap-3 px-6 text-center">
          {phase === 'ready' ? (
            <div className="sticker bg-sun px-5 py-3">
              <p className="font-display text-2xl font-extrabold">
                Hazır mısın?
              </p>
              <p className="text-sm font-medium">
                Dokun ya da boşluk tuşuna bas
              </p>
            </div>
          ) : (
            <div className="sticker bg-card px-6 py-4">
              <p className="font-display text-3xl font-extrabold">Pat! 💥</p>
              <p className="font-bold">
                Skor: {score} · En iyi: {best}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                Tekrar için dokun
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
