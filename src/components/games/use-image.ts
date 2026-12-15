import { useEffect, useState } from 'react'

export type LoadedImage = { img: HTMLImageElement; transparent: boolean }

/** Loads an image for canvas use; also detects whether its corners are transparent. */
export function useCanvasImage(src: string | null) {
  const [state, setState] = useState<LoadedImage | null>(null)
  useEffect(() => {
    let cancelled = false
    if (!src) {
      queueMicrotask(() => !cancelled && setState(null))
      return () => {
        cancelled = true
      }
    }
    cancelled = false
    const img = new Image()
    img.onload = () => {
      if (cancelled) return
      let transparent: boolean
      try {
        const c = document.createElement('canvas')
        c.width = 8
        c.height = 8
        const ctx = c.getContext('2d')!
        ctx.drawImage(img, 0, 0, 8, 8)
        const d = ctx.getImageData(0, 0, 8, 8).data
        transparent =
          d[3] < 20 ||
          d[7 * 4 + 3] < 20 ||
          d[56 * 4 + 3] < 20 ||
          d[63 * 4 + 3] < 20
      } catch {
        transparent = false
      }
      setState({ img, transparent })
    }
    img.onerror = () => !cancelled && setState(null)
    img.src = src
    return () => {
      cancelled = true
    }
  }, [src])
  return state
}

/** Draw image to fully cover a rect (like CSS object-fit: cover). */
export function drawCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  const s = Math.max(w / img.naturalWidth, h / img.naturalHeight)
  const sw = w / s
  const sh = h / s
  ctx.drawImage(
    img,
    (img.naturalWidth - sw) / 2,
    (img.naturalHeight - sh) / 2,
    sw,
    sh,
    x,
    y,
    w,
    h,
  )
}

let audioCtx: AudioContext | null = null
/** Tiny synthesized sound effects — no audio files needed. */
export function blip(
  kind: 'flap' | 'point' | 'hit' | 'thud' | 'line',
  muted = false,
) {
  if (muted || typeof window === 'undefined') return
  try {
    audioCtx ??= new AudioContext()
    const ctx = audioCtx
    const t = ctx.currentTime
    const gain = ctx.createGain()
    gain.connect(ctx.destination)
    if (kind === 'thud' || kind === 'hit') {
      const len = kind === 'thud' ? 0.18 : 0.3
      const buf = ctx.createBuffer(1, ctx.sampleRate * len, ctx.sampleRate)
      const data = buf.getChannelData(0)
      for (let i = 0; i < data.length; i++)
        data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 2
      const src = ctx.createBufferSource()
      src.buffer = buf
      const filter = ctx.createBiquadFilter()
      filter.type = 'lowpass'
      filter.frequency.value =
        kind === 'thud' ? 600 + Math.random() * 500 : 1200
      src.connect(filter)
      filter.connect(gain)
      gain.gain.setValueAtTime(0.7, t)
      src.start(t)
      return
    }
    const osc = ctx.createOscillator()
    osc.connect(gain)
    osc.type = kind === 'flap' ? 'triangle' : 'square'
    const [f1, f2, d] =
      kind === 'flap'
        ? [380, 620, 0.09]
        : kind === 'point'
          ? [880, 1320, 0.12]
          : [520, 1040, 0.2]
    osc.frequency.setValueAtTime(f1, t)
    osc.frequency.exponentialRampToValueAtTime(f2, t + d)
    gain.gain.setValueAtTime(0.12, t)
    gain.gain.exponentialRampToValueAtTime(0.001, t + d + 0.05)
    osc.start(t)
    osc.stop(t + d + 0.06)
  } catch {
    /* sound is optional */
  }
}

type Vowel = [number, number, number]
const VOWELS: Record<string, Vowel> = {
  a: [800, 1150, 2900],
  o: [450, 800, 2830],
  u: [325, 700, 2530],
  i: [270, 2290, 3010],
  e: [420, 1800, 2600],
}
const CRIES: [string, string][] = [
  ['a', 'a'], // "Ah!"
  ['a', 'i'], // "Ay!"
  ['o', 'u'], // "Of!"
  ['u', 'i'], // "Uy!"
  ['e', 'a'], // "Eaah!"
]
let lastCry: GainNode | null = null

/**
 * A synthesized human-like pain cry (formant synthesis, no audio files).
 * `level` 0..1 makes it longer, higher and rougher.
 */
export function painCry(
  level: number,
  kind: 'hit' | 'scream' | 'death' = 'hit',
  muted = false,
) {
  if (muted || typeof window === 'undefined') return
  try {
    audioCtx ??= new AudioContext()
    const ctx = audioCtx
    if (ctx.state === 'suspended') void ctx.resume()
    const t = ctx.currentTime + 0.02
    if (lastCry) {
      lastCry.gain.cancelScheduledValues(ctx.currentTime)
      lastCry.gain.setTargetAtTime(0, ctx.currentTime, 0.02)
    }
    const L = Math.max(0, Math.min(1, level))
    const dur =
      kind === 'death'
        ? 2.4
        : kind === 'scream'
          ? 1.2
          : 0.26 + L * 0.4 + Math.random() * 0.12
    const base =
      (kind === 'death' ? 150 : kind === 'scream' ? 260 : 160 + L * 110) *
      (0.9 + Math.random() * 0.2)

    const comp = ctx.createDynamicsCompressor()
    comp.connect(ctx.destination)
    const out = ctx.createGain()
    out.gain.value = 0.9
    out.connect(comp)
    const master = ctx.createGain()
    master.connect(out)

    const src = ctx.createGain()
    const oscs = [ctx.createOscillator(), ctx.createOscillator()]
    oscs.forEach((osc, i) => {
      osc.type = 'sawtooth'
      osc.detune.value = i === 0 ? 0 : 8 + L * 18
      const f = osc.frequency
      if (kind === 'death') {
        f.setValueAtTime(base * 1.35, t)
        f.linearRampToValueAtTime(base * 1.55, t + 0.2)
        f.exponentialRampToValueAtTime(base * 0.5, t + dur)
      } else {
        f.setValueAtTime(base, t)
        f.linearRampToValueAtTime(base * (1.25 + L * 0.5), t + 0.06)
        f.exponentialRampToValueAtTime(base * 0.72, t + dur)
      }
      const g = ctx.createGain()
      g.gain.value = i === 0 ? 1 : 0.35 + L * 0.4
      osc.connect(g)
      g.connect(src)
    })
    const lfo = ctx.createOscillator()
    lfo.frequency.value =
      kind === 'scream' ? 9 : kind === 'death' ? 4 : 5.5 + Math.random() * 2.5
    const lfoGain = ctx.createGain()
    lfoGain.gain.value = base * (0.02 + L * 0.05)
    lfo.connect(lfoGain)
    oscs.forEach((o) => lfoGain.connect(o.frequency))

    const [v0, v1] =
      kind === 'death'
        ? [VOWELS.a, VOWELS.u]
        : kind === 'scream'
          ? [VOWELS.a, VOWELS.e]
          : (() => {
              const c = CRIES[Math.floor(Math.random() * CRIES.length)]
              return [VOWELS[c[0]], VOWELS[c[1]]]
            })()
    const fg = [1, 0.6, 0.3]
    for (let i = 0; i < 3; i++) {
      const bp = ctx.createBiquadFilter()
      bp.type = 'bandpass'
      bp.Q.value = [9, 11, 14][i]
      bp.frequency.setValueAtTime(v0[i], t)
      bp.frequency.setValueAtTime(v0[i], t + dur * 0.3)
      bp.frequency.linearRampToValueAtTime(v1[i], t + dur * 0.85)
      const g = ctx.createGain()
      g.gain.value = fg[i] * 3.2
      src.connect(bp)
      bp.connect(g)
      g.connect(master)
    }

    // breathy noise
    const buf = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * dur), ctx.sampleRate)
    const data = buf.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    const noise = ctx.createBufferSource()
    noise.buffer = buf
    const nf = ctx.createBiquadFilter()
    nf.type = 'bandpass'
    nf.frequency.value = 1600
    nf.Q.value = 0.8
    const ng = ctx.createGain()
    ng.gain.value = 0.05 + L * 0.12
    noise.connect(nf)
    nf.connect(ng)
    ng.connect(master)

    const peak = 0.55 + L * 0.35
    master.gain.setValueAtTime(0.0001, t)
    master.gain.linearRampToValueAtTime(peak, t + 0.025)
    master.gain.setValueAtTime(peak * 0.85, t + dur * 0.5)
    master.gain.exponentialRampToValueAtTime(0.001, t + dur)

    const end = t + dur + 0.05
    for (const o of [...oscs, lfo]) {
      o.start(t)
      o.stop(end)
    }
    noise.start(t)
    noise.stop(end)
    lastCry = out
  } catch {
    /* sound is optional */
  }
}

export function stopCry() {
  if (!lastCry || !audioCtx) return
  lastCry.gain.cancelScheduledValues(audioCtx.currentTime)
  lastCry.gain.setTargetAtTime(0, audioCtx.currentTime, 0.02)
  lastCry = null
}
