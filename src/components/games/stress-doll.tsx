import { useEffect, useRef, useState } from 'react'
import { Eraser, Volume2, VolumeX } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { blip, drawCover, painCry, stopCry, useCanvasImage } from './use-image'

const W = 600
const H = 600
const CX = W / 2
const CY = 330

type Tool = 'punch' | 'slap' | 'tomato' | 'hammer'
const TOOLS: {
  id: Tool
  label: string
  emoji: string
  power: number
  words: string[]
}[] = [
  {
    id: 'punch',
    label: 'Yumruk',
    emoji: '👊',
    power: 900,
    words: ['POW!', 'GÜM!', 'PAT!'],
  },
  {
    id: 'slap',
    label: 'Tokat',
    emoji: '🖐️',
    power: 1300,
    words: ['ŞAAK!', 'ŞLAP!', 'ÇAT!'],
  },
  {
    id: 'tomato',
    label: 'Domates',
    emoji: '🍅',
    power: 380,
    words: ['ŞLAK!', 'VICIK!'],
  },
  {
    id: 'hammer',
    label: 'Tokmak',
    emoji: '🔨',
    power: 1700,
    words: ['BONK!', 'DANK!', 'KÜT!'],
  },
]

type Part = {
  key: string
  rx: number
  ry: number
  x: number
  y: number
  vx: number
  vy: number
  r: number
}
type Pop = {
  x: number
  y: number
  text: string
  life: number
  rot: number
  color: string
}
type Splat = { part: string; dx: number; dy: number; r: number; seed: number }
type Star = { x: number; y: number; vx: number; vy: number; life: number }

function makeParts(): Part[] {
  const p = (key: string, rx: number, ry: number, r: number): Part => ({
    key,
    rx,
    ry,
    x: rx,
    y: ry,
    vx: 0,
    vy: 0,
    r,
  })
  return [
    p('torso', 0, 0, 62),
    p('head', 0, -128, 66),
    p('lhand', -112, 6, 22),
    p('rhand', 112, 6, 22),
    p('lfoot', -42, 150, 24),
    p('rfoot', 42, 150, 24),
  ]
}

function drawDefaultFace(
  ctx: CanvasRenderingContext2D,
  r: number,
  hurt: number,
) {
  ctx.fillStyle = '#ffd3a8'
  ctx.beginPath()
  ctx.arc(0, 0, r, 0, Math.PI * 2)
  ctx.fill()
  // tuft of hair
  ctx.strokeStyle = '#1b1530'
  ctx.lineWidth = 5
  ctx.beginPath()
  ctx.moveTo(-10, -r + 4)
  ctx.quadraticCurveTo(-4, -r - 22, 6, -r + 2)
  ctx.quadraticCurveTo(14, -r - 18, 20, -r + 8)
  ctx.stroke()
  ctx.fillStyle = '#ff9aa8'
  ctx.globalAlpha = 0.6
  ctx.beginPath()
  ctx.arc(-36, 16, 10, 0, Math.PI * 2)
  ctx.arc(36, 16, 10, 0, Math.PI * 2)
  ctx.fill()
  ctx.globalAlpha = 1
  ctx.fillStyle = '#1b1530'
  ctx.lineWidth = 5
  if (hurt > 0) {
    for (const ex of [-22, 22]) {
      ctx.beginPath()
      ctx.moveTo(ex - 9, -14)
      ctx.lineTo(ex + 9, 2)
      ctx.moveTo(ex + 9, -14)
      ctx.lineTo(ex - 9, 2)
      ctx.stroke()
    }
    ctx.beginPath()
    ctx.ellipse(0, 28, 12, 15, 0, 0, Math.PI * 2)
    ctx.fill()
  } else {
    ctx.beginPath()
    ctx.arc(-22, -6, 7, 0, Math.PI * 2)
    ctx.arc(22, -6, 7, 0, Math.PI * 2)
    ctx.fill()
    ctx.beginPath()
    ctx.arc(0, 18, 18, 0.15 * Math.PI, 0.85 * Math.PI)
    ctx.stroke()
  }
}

export function StressDollGame({ faceSrc }: { faceSrc: string | null }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const face = useCanvasImage(faceSrc)
  const faceRef = useRef(face)
  useEffect(() => {
    faceRef.current = face
  }, [face])
  const [tool, setTool] = useState<Tool>('punch')
  const toolRef = useRef(tool)
  useEffect(() => {
    toolRef.current = tool
  }, [tool])
  const [hits, setHits] = useState(0)
  const [muted, setMuted] = useState(false)
  const mutedRef = useRef(muted)
  useEffect(() => {
    mutedRef.current = muted
  }, [muted])

  const world = useRef({
    parts: makeParts(),
    pops: [] as Pop[],
    splats: [] as Splat[],
    stars: [] as Star[],
    hurt: 0,
    shake: 0,
    drag: null as null | {
      part: Part
      px: number
      py: number
      startX: number
      startY: number
      moved: boolean
    },
    hits: 0,
    damage: 0,
  })
  const [damage, setDamage] = useState(0)

  useEffect(() => {
    const canvas = canvasRef.current!
    const ctx = canvas.getContext('2d')!
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    canvas.width = W * dpr
    canvas.height = H * dpr
    ctx.scale(dpr, dpr)
    const w = world.current

    const toLocal = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect()
      return {
        x: ((e.clientX - rect.left) / rect.width) * W,
        y: ((e.clientY - rect.top) / rect.height) * H,
      }
    }
    const torso = () => w.parts[0]
    const worldPos = (p: Part) =>
      p.key === 'torso'
        ? { x: CX + p.x, y: CY + p.y }
        : { x: CX + torso().x + p.x, y: CY + torso().y + p.y }

    const nearest = (x: number, y: number) => {
      let best: Part | null = null
      let bestD = Infinity
      for (const p of w.parts) {
        const wp = worldPos(p)
        const d = Math.hypot(wp.x - x, wp.y - y) - p.r
        if (d < bestD) {
          bestD = d
          best = p
        }
      }
      return bestD < 40 ? best : null
    }

    const hit = (x: number, y: number) => {
      const part = nearest(x, y)
      if (!part) return
      const t = TOOLS.find((tt) => tt.id === toolRef.current)!
      const wp = worldPos(part)
      let dx = wp.x - x
      let dy = wp.y - y
      const len = Math.hypot(dx, dy) || 1
      dx /= len
      dy /= len
      if (t.id === 'slap') {
        dx = x < wp.x ? 1 : -1
        dy = -0.2
      }
      const power = t.power * (0.85 + Math.random() * 0.3)
      part.vx += dx * power
      part.vy += dy * power
      for (const o of w.parts) {
        if (o === part) continue
        o.vx += dx * power * 0.25
        o.vy += dy * power * 0.25
      }
      if (part.key !== 'torso') {
        torso().vx += dx * power * 0.2
        torso().vy += dy * power * 0.2
      }
      w.hurt = 0.6
      w.shake = t.id === 'hammer' ? 14 : t.id === 'slap' ? 6 : 4
      w.pops.push({
        x,
        y: y - 10,
        text: t.words[Math.floor(Math.random() * t.words.length)],
        life: 0.8,
        rot: (Math.random() - 0.5) * 0.6,
        color: ['#ffd23f', '#ff5fa2', '#4cc9f0', '#9be564'][
          Math.floor(Math.random() * 4)
        ],
      })
      if (t.id === 'tomato' && w.splats.length < 40) {
        const base =
          part.key === 'torso' || part.key === 'head' ? part : torso()
        const bp = worldPos(base)
        w.splats.push({
          part: base.key,
          dx: x - bp.x,
          dy: y - bp.y,
          r: 16 + Math.random() * 14,
          seed: Math.random() * 10,
        })
      }
      if (t.id === 'hammer') {
        for (let i = 0; i < 6; i++) {
          const a = Math.random() * Math.PI * 2
          w.stars.push({
            x,
            y,
            vx: Math.cos(a) * 220,
            vy: Math.sin(a) * 220 - 120,
            life: 0.9,
          })
        }
      }
      w.hits++
      w.damage = Math.min(
        100,
        w.damage +
          (t.id === 'hammer'
            ? 6
            : t.id === 'slap'
              ? 4
              : t.id === 'tomato'
                ? 2
                : 3),
      )
      setHits(w.hits)
      setDamage(w.damage)
      blip(t.id === 'tomato' ? 'thud' : 'hit', mutedRef.current)
      painCry(w.damage / 100, w.damage >= 100 ? 'death' : 'hit', mutedRef.current)
    }

    const onDown = (e: PointerEvent) => {
      e.preventDefault()
      canvas.setPointerCapture(e.pointerId)
      const { x, y } = toLocal(e)
      const part = nearest(x, y)
      if (part)
        w.drag = { part, px: x, py: y, startX: x, startY: y, moved: false }
      else hit(x, y)
    }
    const onMove = (e: PointerEvent) => {
      if (!w.drag) return
      const { x, y } = toLocal(e)
      if (Math.hypot(x - w.drag.startX, y - w.drag.startY) > 12)
        w.drag.moved = true
      w.drag.px = x
      w.drag.py = y
    }
    const onUp = (e: PointerEvent) => {
      const d = w.drag
      w.drag = null
      if (d && !d.moved) {
        const { x, y } = toLocal(e)
        hit(x, y)
      }
    }
    canvas.addEventListener('pointerdown', onDown)
    canvas.addEventListener('pointermove', onMove)
    canvas.addEventListener('pointerup', onUp)
    canvas.addEventListener('pointercancel', onUp)

    let last = performance.now()
    let raf = 0
    const loop = (now: number) => {
      const dt = Math.min(0.033, (now - last) / 1000)
      last = now

      // springs
      for (const p of w.parts) {
        const k = p.key === 'torso' ? 60 : p.key === 'head' ? 90 : 45
        const damp = p.key === 'torso' ? 6 : 5
        if (w.drag && w.drag.part === p) {
          const base =
            p.key === 'torso'
              ? { x: CX, y: CY }
              : { x: CX + torso().x, y: CY + torso().y }
          const tx = w.drag.px - base.x
          const ty = w.drag.py - base.y
          p.vx = (tx - p.x) / Math.max(dt, 0.001)
          p.vy = (ty - p.y) / Math.max(dt, 0.001)
          p.x = tx
          p.y = ty
          continue
        }
        p.vx += (-(p.x - p.rx) * k - p.vx * damp) * dt
        p.vy += (-(p.y - p.ry) * k - p.vy * damp) * dt
        p.x += p.vx * dt
        p.y += p.vy * dt
        // keep the limb attached at a sane distance
        if (p.key !== 'torso') {
          const max = Math.hypot(p.rx, p.ry) * 1.6
          const d = Math.hypot(p.x, p.y)
          if (d > max) {
            p.x *= max / d
            p.y *= max / d
          }
        } else {
          p.x = Math.max(-220, Math.min(220, p.x))
          p.y = Math.max(-160, Math.min(110, p.y))
        }
      }
      w.hurt = Math.max(0, w.hurt - dt)
      w.shake = Math.max(0, w.shake - dt * 40)

      ctx.save()
      if (w.shake)
        ctx.translate(
          (Math.random() - 0.5) * w.shake,
          (Math.random() - 0.5) * w.shake,
        )

      // room
      const wall = ctx.createLinearGradient(0, 0, 0, H)
      wall.addColorStop(0, '#fff4c2')
      wall.addColorStop(1, '#ffd9e8')
      ctx.fillStyle = wall
      ctx.fillRect(-20, -20, W + 40, H + 40)
      ctx.fillStyle = 'rgba(27,21,48,.07)'
      for (let x = 0; x < W; x += 24)
        for (let y = 0; y < H - 90; y += 24)
          ctx.fillRect(x + ((y / 24) % 2) * 12, y, 3, 3)
      ctx.fillStyle = '#b9e4ff'
      ctx.fillRect(-20, H - 90, W + 40, 120)
      ctx.fillStyle = '#1b1530'
      ctx.fillRect(-20, H - 92, W + 40, 4)

      const t = torso()
      const tp = { x: CX + t.x, y: CY + t.y }
      const at = (key: string) => {
        const p = w.parts.find((pp) => pp.key === key)!
        return { x: tp.x + p.x, y: tp.y + p.y, p }
      }
      const head = at('head')

      // shadow
      ctx.fillStyle = 'rgba(27,21,48,.15)'
      ctx.beginPath()
      ctx.ellipse(
        tp.x,
        H - 70,
        90 - Math.min(60, Math.abs(t.y) * 0.3),
        14,
        0,
        0,
        Math.PI * 2,
      )
      ctx.fill()

      ctx.lineCap = 'round'
      ctx.strokeStyle = '#1b1530'
      // limbs
      const limb = (
        fromX: number,
        fromY: number,
        key: string,
        color: string,
      ) => {
        const e = at(key)
        ctx.lineWidth = 22
        ctx.strokeStyle = '#1b1530'
        ctx.beginPath()
        ctx.moveTo(fromX, fromY)
        ctx.quadraticCurveTo(
          (fromX + e.x) / 2,
          (fromY + e.y) / 2 + 18,
          e.x,
          e.y,
        )
        ctx.stroke()
        ctx.lineWidth = 15
        ctx.strokeStyle = color
        ctx.stroke()
        ctx.fillStyle = color
        ctx.lineWidth = 4
        ctx.strokeStyle = '#1b1530'
        ctx.beginPath()
        ctx.arc(e.x, e.y, e.p.r, 0, Math.PI * 2)
        ctx.fill()
        ctx.stroke()
      }
      limb(tp.x - 30, tp.y + 50, 'lfoot', '#4cc9f0')
      limb(tp.x + 30, tp.y + 50, 'rfoot', '#4cc9f0')
      limb(tp.x - 48, tp.y - 30, 'lhand', '#ffd3a8')
      limb(tp.x + 48, tp.y - 30, 'rhand', '#ffd3a8')

      // neck
      ctx.lineWidth = 18
      ctx.strokeStyle = '#1b1530'
      ctx.beginPath()
      ctx.moveTo(tp.x, tp.y - 50)
      ctx.lineTo(head.x, head.y + 40)
      ctx.stroke()

      // torso (striped shirt)
      ctx.save()
      ctx.translate(tp.x, tp.y)
      ctx.rotate(t.vx * 0.0004)
      ctx.beginPath()
      ctx.roundRect(-58, -64, 116, 132, 40)
      ctx.save()
      ctx.clip()
      for (let i = -64; i < 70; i += 22) {
        ctx.fillStyle = (i / 22) % 2 === 0 ? '#ff5fa2' : '#ffffff'
        ctx.fillRect(-60, i, 120, 22)
      }
      for (const s of w.splats.filter((sp) => sp.part === 'torso'))
        drawSplat(ctx, s.dx, s.dy, s.r, s.seed)
      ctx.restore()
      ctx.lineWidth = 5
      ctx.strokeStyle = '#1b1530'
      ctx.stroke()
      ctx.restore()

      // head
      ctx.save()
      ctx.translate(head.x, head.y)
      ctx.rotate((head.p.x - head.p.rx) * 0.006)
      const r = head.p.r
      const f = faceRef.current
      if (f && f.transparent) {
        const ratio = f.img.naturalWidth / f.img.naturalHeight
        const size = r * 2.3
        const fw = ratio >= 1 ? size : size * ratio
        const fh = ratio >= 1 ? size / ratio : size
        ctx.drawImage(f.img, -fw / 2, -fh / 2, fw, fh)
      } else {
        ctx.beginPath()
        ctx.arc(0, 0, r, 0, Math.PI * 2)
        ctx.save()
        ctx.clip()
        if (f) drawCover(ctx, f.img, -r, -r, r * 2, r * 2)
        else drawDefaultFace(ctx, r, w.hurt)
        if (f && w.hurt > 0) {
          ctx.fillStyle = `rgba(255,40,60,${w.hurt * 0.5})`
          ctx.fillRect(-r, -r, r * 2, r * 2)
        }
        for (const s of w.splats.filter((sp) => sp.part === 'head'))
          drawSplat(ctx, s.dx, s.dy, s.r, s.seed)
        ctx.restore()
        ctx.lineWidth = 5
        ctx.strokeStyle = '#1b1530'
        ctx.stroke()
      }
      if (w.damage > 40) {
        // bandage
        ctx.fillStyle = '#fff'
        ctx.strokeStyle = '#1b1530'
        ctx.lineWidth = 3
        ctx.save()
        ctx.rotate(-0.5)
        ctx.fillRect(-r * 0.2, -r * 0.95, r * 0.9, 18)
        ctx.strokeRect(-r * 0.2, -r * 0.95, r * 0.9, 18)
        ctx.restore()
      }
      if (w.hurt > 0 || w.damage > 70) {
        const n = 3
        for (let i = 0; i < n; i++) {
          const a = now / 300 + (i * Math.PI * 2) / n
          ctx.font = '22px sans-serif'
          ctx.fillText(
            '⭐',
            Math.cos(a) * (r + 10) - 10,
            -r - 8 + Math.sin(a) * 10,
          )
        }
      }
      ctx.restore()

      // particles
      for (const s of w.stars) {
        s.vy += 600 * dt
        s.x += s.vx * dt
        s.y += s.vy * dt
        s.life -= dt
        ctx.globalAlpha = Math.max(0, s.life)
        ctx.font = '26px sans-serif'
        ctx.fillText('✨', s.x, s.y)
      }
      w.stars = w.stars.filter((s) => s.life > 0)
      ctx.globalAlpha = 1
      for (const p of w.pops) {
        p.life -= dt
        p.y -= 50 * dt
        const scale = 1 + (0.8 - p.life) * 0.6
        ctx.save()
        ctx.translate(p.x, p.y)
        ctx.rotate(p.rot)
        ctx.scale(scale, scale)
        ctx.globalAlpha = Math.max(0, Math.min(1, p.life * 2))
        ctx.font = '900 40px "Bricolage Grotesque", sans-serif'
        ctx.textAlign = 'center'
        ctx.lineWidth = 8
        ctx.strokeStyle = '#1b1530'
        ctx.strokeText(p.text, 0, 0)
        ctx.fillStyle = p.color
        ctx.fillText(p.text, 0, 0)
        ctx.restore()
      }
      w.pops = w.pops.filter((p) => p.life > 0)
      ctx.globalAlpha = 1
      ctx.restore()
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(raf)
      canvas.removeEventListener('pointerdown', onDown)
      canvas.removeEventListener('pointermove', onMove)
      canvas.removeEventListener('pointerup', onUp)
      canvas.removeEventListener('pointercancel', onUp)
    }
  }, [])

  const reset = () => {
    stopCry()
    const w = world.current
    w.splats = []
    w.damage = 0
    w.hits = 0
    w.parts = makeParts()
    setHits(0)
    setDamage(0)
  }

  return (
    <div className="space-y-4">
      <div className="relative mx-auto w-full max-w-[600px]">
        <canvas
          ref={canvasRef}
          aria-label="Stres kuklası. Vurmak için kuklaya tıkla, sürükleyip fırlatabilirsin."
          className="sticker block aspect-square w-full cursor-crosshair touch-none select-none"
        />
        <div className="pointer-events-none absolute left-3 top-3 rounded-xl border-2 border-ink bg-card px-3 py-1.5 text-sm font-bold">
          Vuruş: {hits}
        </div>
        <Button
          variant="outline"
          size="icon-sm"
          className="absolute right-3 top-3"
          onClick={() => setMuted((m) => !m)}
          aria-label={muted ? 'Sesi aç' : 'Sesi kapat'}
        >
          {muted ? <VolumeX /> : <Volume2 />}
        </Button>
        <div className="absolute inset-x-3 bottom-3 rounded-xl border-2 border-ink bg-card p-2">
          <div className="mb-1 flex justify-between text-xs font-bold">
            <span>Stres atma seviyesi</span>
            <span>%{Math.round(damage)}</span>
          </div>
          <div className="h-3 overflow-hidden rounded-full border-2 border-ink bg-muted">
            <div
              className="h-full bg-bubble transition-[width] duration-200"
              style={{ width: `${damage}%` }}
            />
          </div>
        </div>
      </div>
      <div
        className="mx-auto flex max-w-[600px] flex-wrap justify-center gap-2"
        role="radiogroup"
        aria-label="Alet seç"
      >
        {TOOLS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="radio"
            aria-checked={tool === t.id}
            onClick={() => setTool(t.id)}
            className={`sticker-sm press flex items-center gap-2 px-4 py-2 font-bold ${tool === t.id ? 'bg-sun' : 'bg-card'}`}
          >
            <span className="text-2xl">{t.emoji}</span> {t.label}
          </button>
        ))}
        <Button variant="outline" className="h-auto py-2" onClick={reset}>
          <Eraser /> Temizle
        </Button>
      </div>
    </div>
  )
}

function drawSplat(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  seed: number,
) {
  ctx.fillStyle = 'rgba(220,30,40,.85)'
  ctx.beginPath()
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2
    const rr = r * (0.7 + 0.45 * Math.abs(Math.sin(seed * 3 + i * 1.7)))
    const px = x + Math.cos(a) * rr
    const py = y + Math.sin(a) * rr
    if (i === 0) ctx.moveTo(px, py)
    else ctx.lineTo(px, py)
  }
  ctx.closePath()
  ctx.fill()
  ctx.fillStyle = 'rgba(255,255,255,.35)'
  ctx.beginPath()
  ctx.arc(x - r * 0.25, y - r * 0.25, r * 0.22, 0, Math.PI * 2)
  ctx.fill()
}
