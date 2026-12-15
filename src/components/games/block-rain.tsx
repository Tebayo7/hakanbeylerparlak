import { useCallback, useEffect, useRef, useState } from 'react'
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ChevronsDown,
  Pause,
  Play,
  RotateCw,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { blip } from './use-image'

const COLS = 10
const ROWS = 20
const CELL = 30

// Our own candy palette.
const COLORS = [
  '',
  '#ffd23f',
  '#ff5fa2',
  '#4cc9f0',
  '#9be564',
  '#ff8c42',
  '#b388ff',
  '#ff4d4d',
]
const SHAPES: number[][][] = [
  [],
  [
    [1, 1],
    [1, 1],
  ],
  [
    [0, 0, 0, 0],
    [2, 2, 2, 2],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
  ],
  [
    [0, 3, 0],
    [3, 3, 3],
    [0, 0, 0],
  ],
  [
    [0, 4, 4],
    [4, 4, 0],
    [0, 0, 0],
  ],
  [
    [5, 5, 0],
    [0, 5, 5],
    [0, 0, 0],
  ],
  [
    [6, 0, 0],
    [6, 6, 6],
    [0, 0, 0],
  ],
  [
    [0, 0, 7],
    [7, 7, 7],
    [0, 0, 0],
  ],
]
const LINE_POINTS = [0, 100, 300, 500, 800]

type Piece = { shape: number[][]; x: number; y: number; type: number }

const emptyBoard = () =>
  Array.from({ length: ROWS }, () => Array<number>(COLS).fill(0))
const rotate = (m: number[][]) =>
  m[0].map((_, i) => m.map((row) => row[i]).reverse())

function collides(
  board: number[][],
  p: Piece,
  dx = 0,
  dy = 0,
  shape = p.shape,
) {
  for (let y = 0; y < shape.length; y++)
    for (let x = 0; x < shape[y].length; x++) {
      if (!shape[y][x]) continue
      const nx = p.x + x + dx
      const ny = p.y + y + dy
      if (nx < 0 || nx >= COLS || ny >= ROWS) return true
      if (ny >= 0 && board[ny][nx]) return true
    }
  return false
}

function makeBag() {
  const bag = [1, 2, 3, 4, 5, 6, 7]
  for (let i = bag.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[bag[i], bag[j]] = [bag[j], bag[i]]
  }
  return bag
}

function drawCell(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  color: string,
  size = CELL,
  alpha = 1,
) {
  ctx.globalAlpha = alpha
  ctx.fillStyle = color
  ctx.fillRect(x + 1, y + 1, size - 2, size - 2)
  ctx.fillStyle = 'rgba(255,255,255,.45)'
  ctx.fillRect(x + 4, y + 4, size * 0.35, size * 0.18)
  ctx.strokeStyle = '#1b1530'
  ctx.lineWidth = 2
  ctx.strokeRect(x + 1, y + 1, size - 2, size - 2)
  ctx.globalAlpha = 1
}

export function BlockRainGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const nextRef = useRef<HTMLCanvasElement>(null)
  const [ui, setUi] = useState({
    score: 0,
    lines: 0,
    level: 1,
    over: false,
    paused: false,
    started: false,
  })
  const [best, setBest] = useState(0)

  const s = useRef({
    board: emptyBoard(),
    piece: null as Piece | null,
    bag: [] as number[],
    next: 0,
    score: 0,
    lines: 0,
    level: 1,
    over: false,
    paused: false,
    started: false,
    dropTimer: 0,
    flash: [] as number[],
    flashT: 0,
  })

  useEffect(() => {
    const saved = Number(localStorage.getItem('blok-yagmuru-best') ?? 0)
    // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage is only readable after hydration
    if (saved) setBest(saved)
  }, [])

  const sync = useCallback(() => {
    const g = s.current
    setUi({
      score: g.score,
      lines: g.lines,
      level: g.level,
      over: g.over,
      paused: g.paused,
      started: g.started,
    })
  }, [])

  const take = useCallback(() => {
    const g = s.current
    if (g.bag.length === 0) g.bag = makeBag()
    return g.bag.pop()!
  }, [])

  const spawn = useCallback(() => {
    const g = s.current
    const type = g.next || take()
    g.next = take()
    const shape = SHAPES[type].map((r) => [...r])
    g.piece = {
      shape,
      type,
      x: Math.floor((COLS - shape[0].length) / 2),
      y: type === 2 ? -1 : 0,
    }
    if (collides(g.board, g.piece)) {
      g.over = true
      g.piece = null
      blip('hit')
      setBest((b) => {
        const nb = Math.max(b, g.score)
        localStorage.setItem('blok-yagmuru-best', String(nb))
        return nb
      })
      sync()
    }
  }, [take, sync])

  const lock = useCallback(() => {
    const g = s.current
    const p = g.piece!
    p.shape.forEach((row, y) =>
      row.forEach((v, x) => {
        if (v && p.y + y >= 0) g.board[p.y + y][p.x + x] = v
      }),
    )
    const full: number[] = []
    g.board.forEach((row, y) => row.every(Boolean) && full.push(y))
    if (full.length) {
      g.flash = full
      g.flashT = 0.18
      g.board = g.board.filter((_, y) => !full.includes(y))
      while (g.board.length < ROWS) g.board.unshift(Array<number>(COLS).fill(0))
      g.lines += full.length
      g.score += LINE_POINTS[full.length] * g.level
      g.level = 1 + Math.floor(g.lines / 10)
      blip('line')
    } else blip('thud')
    spawn()
    sync()
  }, [spawn, sync])

  const start = useCallback(() => {
    const g = s.current
    g.board = emptyBoard()
    g.bag = []
    g.next = 0
    g.score = 0
    g.lines = 0
    g.level = 1
    g.over = false
    g.paused = false
    g.started = true
    g.dropTimer = 0
    spawn()
    sync()
  }, [spawn, sync])

  const act = useCallback(
    (a: 'left' | 'right' | 'down' | 'rotate' | 'drop' | 'pause') => {
      const g = s.current
      if (a === 'pause') {
        if (g.started && !g.over) {
          g.paused = !g.paused
          sync()
        }
        return
      }
      if (!g.started || g.over) {
        if (a === 'drop' || a === 'rotate') start()
        return
      }
      if (g.paused || !g.piece) return
      const p = g.piece
      if (a === 'left' && !collides(g.board, p, -1)) p.x--
      if (a === 'right' && !collides(g.board, p, 1)) p.x++
      if (a === 'down') {
        if (!collides(g.board, p, 0, 1)) {
          p.y++
          g.score += 1
          g.dropTimer = 0
        } else lock()
      }
      if (a === 'rotate') {
        const r = rotate(p.shape)
        for (const kick of [0, -1, 1, -2, 2]) {
          if (!collides(g.board, p, kick, 0, r)) {
            p.shape = r
            p.x += kick
            break
          }
        }
      }
      if (a === 'drop') {
        let d = 0
        while (!collides(g.board, p, 0, d + 1)) d++
        p.y += d
        g.score += d * 2
        lock()
      }
    },
    [lock, start, sync],
  )

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const map: Record<string, Parameters<typeof act>[0]> = {
        ArrowLeft: 'left',
        ArrowRight: 'right',
        ArrowDown: 'down',
        ArrowUp: 'rotate',
        KeyX: 'rotate',
        KeyZ: 'rotate',
        Space: 'drop',
        KeyP: 'pause',
        Escape: 'pause',
      }
      const a = map[e.code]
      if (!a) return
      const tag = (document.activeElement as HTMLElement | null)?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA') return
      e.preventDefault()
      act(a)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [act])

  useEffect(() => {
    const canvas = canvasRef.current!
    const ctx = canvas.getContext('2d')!
    const nctx = nextRef.current!.getContext('2d')!
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    canvas.width = COLS * CELL * dpr
    canvas.height = ROWS * CELL * dpr
    ctx.scale(dpr, dpr)
    nextRef.current!.width = 120 * dpr
    nextRef.current!.height = 90 * dpr
    nctx.scale(dpr, dpr)

    let last = performance.now()
    let raf = 0
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const g = s.current
      if (g.started && !g.over && !g.paused && g.piece) {
        g.dropTimer += dt
        const interval = Math.max(0.07, 0.8 * Math.pow(0.85, g.level - 1))
        if (g.dropTimer >= interval) {
          g.dropTimer = 0
          if (!collides(g.board, g.piece, 0, 1)) g.piece.y++
          else lock()
        }
      }
      if (g.flashT > 0) g.flashT -= dt

      // board
      ctx.fillStyle = '#211a3a'
      ctx.fillRect(0, 0, COLS * CELL, ROWS * CELL)
      ctx.strokeStyle = 'rgba(255,255,255,.06)'
      ctx.lineWidth = 1
      for (let x = 1; x < COLS; x++) {
        ctx.beginPath()
        ctx.moveTo(x * CELL, 0)
        ctx.lineTo(x * CELL, ROWS * CELL)
        ctx.stroke()
      }
      for (let y = 1; y < ROWS; y++) {
        ctx.beginPath()
        ctx.moveTo(0, y * CELL)
        ctx.lineTo(COLS * CELL, y * CELL)
        ctx.stroke()
      }
      g.board.forEach((row, y) =>
        row.forEach(
          (v, x) => v && drawCell(ctx, x * CELL, y * CELL, COLORS[v]),
        ),
      )
      if (g.piece) {
        const p = g.piece
        let d = 0
        while (!collides(g.board, p, 0, d + 1)) d++
        p.shape.forEach((row, y) =>
          row.forEach((v, x) => {
            if (!v) return
            drawCell(
              ctx,
              (p.x + x) * CELL,
              (p.y + y + d) * CELL,
              COLORS[v],
              CELL,
              0.22,
            )
            if (p.y + y >= 0)
              drawCell(ctx, (p.x + x) * CELL, (p.y + y) * CELL, COLORS[v])
          }),
        )
      }
      if (g.flashT > 0) {
        ctx.fillStyle = `rgba(255,255,255,${g.flashT * 4})`
        ctx.fillRect(0, 0, COLS * CELL, ROWS * CELL)
      }

      // next
      nctx.clearRect(0, 0, 120, 90)
      if (g.next) {
        const shape = SHAPES[g.next]
        const cells = shape.flatMap((r, y) =>
          r.map((v, x) => (v ? [x, y] : null)).filter(Boolean),
        ) as number[][]
        const minX = Math.min(...cells.map((c) => c[0]))
        const maxX = Math.max(...cells.map((c) => c[0]))
        const minY = Math.min(...cells.map((c) => c[1]))
        const maxY = Math.max(...cells.map((c) => c[1]))
        const size = 24
        const ox = (120 - (maxX - minX + 1) * size) / 2
        const oy = (90 - (maxY - minY + 1) * size) / 2
        for (const [x, y] of cells)
          drawCell(
            nctx,
            ox + (x - minX) * size,
            oy + (y - minY) * size,
            COLORS[g.next],
            size,
          )
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [lock])

  // Swipe controls on the board
  const touch = useRef<{
    x: number
    y: number
    t: number
    moved: boolean
  } | null>(null)

  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start sm:justify-center">
      <div className="relative w-full max-w-[300px]">
        <canvas
          ref={canvasRef}
          aria-label="Blok Yağmuru oyun alanı"
          className="sticker block aspect-[1/2] w-full touch-none select-none"
          onPointerDown={(e) => {
            touch.current = {
              x: e.clientX,
              y: e.clientY,
              t: performance.now(),
              moved: false,
            }
          }}
          onPointerMove={(e) => {
            const t = touch.current
            if (!t) return
            const dx = e.clientX - t.x
            const dy = e.clientY - t.y
            if (Math.abs(dx) > 24) {
              act(dx > 0 ? 'right' : 'left')
              t.x = e.clientX
              t.moved = true
            } else if (dy > 28) {
              act('down')
              t.y = e.clientY
              t.moved = true
            }
          }}
          onPointerUp={(e) => {
            const t = touch.current
            touch.current = null
            if (!t || t.moved) return
            if (e.clientY - t.y < -40) act('drop')
            else act('rotate')
          }}
        />
        {(!ui.started || ui.over || ui.paused) && (
          <div className="absolute inset-0 grid place-items-center p-4">
            <div className="sticker bg-sun px-5 py-4 text-center">
              <p className="font-display text-2xl font-extrabold">
                {ui.over ? 'Bitti! 🧱' : ui.paused ? 'Mola ☕' : 'Blok Yağmuru'}
              </p>
              {ui.over && <p className="font-bold">Skor: {ui.score}</p>}
              <Button
                className="mt-3"
                variant="outline"
                onClick={() => (ui.paused ? act('pause') : start())}
              >
                {ui.paused ? 'Devam et' : ui.over ? 'Tekrar oyna' : 'Başla'}
              </Button>
            </div>
          </div>
        )}
      </div>

      <div className="grid w-full max-w-[300px] gap-3 sm:w-48">
        <div className="sticker grid grid-cols-3 gap-2 p-3 text-center sm:grid-cols-1">
          <Stat label="Skor" value={ui.score} />
          <Stat label="Satır" value={ui.lines} />
          <Stat label="Seviye" value={ui.level} />
        </div>
        <div className="sticker p-3 text-center">
          <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
            Sıradaki
          </p>
          <canvas
            ref={nextRef}
            className="mx-auto h-[90px] w-[120px]"
            aria-hidden
          />
          <p className="text-xs text-muted-foreground">En iyi: {best}</p>
        </div>
        <div className="grid grid-cols-3 gap-2 sm:hidden">
          <Button
            variant="outline"
            size="lg"
            onClick={() => act('left')}
            aria-label="Sola"
          >
            <ArrowLeft />
          </Button>
          <Button
            variant="outline"
            size="lg"
            onClick={() => act('rotate')}
            aria-label="Döndür"
          >
            <RotateCw />
          </Button>
          <Button
            variant="outline"
            size="lg"
            onClick={() => act('right')}
            aria-label="Sağa"
          >
            <ArrowRight />
          </Button>
          <Button
            variant="outline"
            size="lg"
            onClick={() => act('down')}
            aria-label="Aşağı"
          >
            <ArrowDown />
          </Button>
          <Button size="lg" onClick={() => act('drop')} aria-label="Bırak">
            <ChevronsDown />
          </Button>
          <Button
            variant="outline"
            size="lg"
            onClick={() => act('pause')}
            aria-label="Duraklat"
          >
            {ui.paused ? <Play /> : <Pause />}
          </Button>
        </div>
        <Button
          variant="outline"
          className="hidden sm:inline-flex"
          onClick={() => act('pause')}
          disabled={!ui.started || ui.over}
        >
          {ui.paused ? <Play /> : <Pause />} {ui.paused ? 'Devam' : 'Duraklat'}
        </Button>
      </div>
    </div>
  )
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      <p className="font-display text-2xl font-extrabold">{value}</p>
    </div>
  )
}
