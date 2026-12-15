import { createFileRoute } from '@tanstack/react-router'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Loader2, Send, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { PageTitle } from '@/components/gallery'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { useSite } from '@/lib/use-site'

export const Route = createFileRoute('/sohbet')({
  head: () => ({ meta: [{ title: 'Sohbet · Hakan Beyler Parlak' }] }),
  component: Page,
})

type Message = { id: number; name: string; body: string; createdAt: string }

const NAME_KEY = 'hbp_chat_name'
const POLL_MS = 3000
const COLORS = ['bg-sun', 'bg-sky', 'bg-bubble text-white', 'bg-lime']

function colorFor(name: string) {
  let h = 0
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0
  return COLORS[h % COLORS.length]
}

function timeLabel(iso: string) {
  const d = new Date(iso)
  const today = new Date().toDateString() === d.toDateString()
  return d.toLocaleString('tr-TR', {
    hour: '2-digit',
    minute: '2-digit',
    ...(today ? {} : { day: 'numeric', month: 'short' }),
  })
}

function Page() {
  const { isAdmin } = useSite()
  const [name, setName] = useState('')
  const [nameDraft, setNameDraft] = useState('')
  const [nameReady, setNameReady] = useState(false)
  const [messages, setMessages] = useState<Message[]>([])
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const lastId = useRef(0)
  const listRef = useRef<HTMLDivElement>(null)
  const stickToBottom = useRef(true)

  useEffect(() => {
    const saved = localStorage.getItem(NAME_KEY) ?? ''
    // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage is only readable after hydration
    setName(saved)
    setNameDraft(saved)
    setNameReady(true)
  }, [])

  const merge = useCallback((incoming: Message[]) => {
    if (incoming.length === 0) return
    setMessages((prev) => {
      const seen = new Set(prev.map((m) => m.id))
      const next = [...prev, ...incoming.filter((m) => !seen.has(m.id))]
      next.sort((a, b) => a.id - b.id)
      lastId.current = next.at(-1)?.id ?? lastId.current
      return next.slice(-300)
    })
  }, [])

  useEffect(() => {
    let cancelled = false
    let timer: ReturnType<typeof setTimeout>
    const poll = async () => {
      try {
        const q = lastId.current ? `?after=${lastId.current}` : ''
        const res = await fetch(`/api/chat${q}`, { cache: 'no-store' })
        if (!res.ok) throw new Error(String(res.status))
        const data = (await res.json()) as { messages: Message[] }
        if (cancelled) return
        merge(data.messages)
        setStatus('ready')
      } catch {
        if (!cancelled) setStatus((s) => (s === 'loading' ? 'error' : s))
      }
      if (!cancelled)
        timer = setTimeout(poll, document.hidden ? POLL_MS * 4 : POLL_MS)
    }
    poll()
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [merge])

  useEffect(() => {
    const el = listRef.current
    if (el && stickToBottom.current) el.scrollTop = el.scrollHeight
  }, [messages])

  const onScroll = () => {
    const el = listRef.current
    if (!el) return
    stickToBottom.current =
      el.scrollHeight - el.scrollTop - el.clientHeight < 80
  }

  const saveName = (e: React.FormEvent) => {
    e.preventDefault()
    const n = nameDraft.trim().slice(0, 24)
    if (!n) return
    localStorage.setItem(NAME_KEY, n)
    setName(n)
  }

  const send = async (e: React.FormEvent) => {
    e.preventDefault()
    const body = text.trim()
    if (!body || sending) return
    setSending(true)
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, body }),
      })
      const data = (await res.json().catch(() => ({}))) as Partial<Message> & {
        error?: string
      }
      if (!res.ok) throw new Error(data.error ?? 'Mesaj gönderilemedi')
      stickToBottom.current = true
      merge([data as Message])
      setText('')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Mesaj gönderilemedi')
    } finally {
      setSending(false)
    }
  }

  const remove = async (id: number) => {
    const res = await fetch(`/api/chat?id=${id}`, { method: 'DELETE' })
    if (!res.ok) {
      toast.error('Silinemedi')
      return
    }
    setMessages((prev) => prev.filter((m) => m.id !== id))
  }

  return (
    <div className="mx-auto max-w-content">
      <PageTitle
        emoji="💬"
        title="Sohbet"
        sub="Siteye giren herkes burada. Laf at, kaç."
        color="bg-sky"
      />

      <div className="sticker flex h-[min(70vh,640px)] flex-col overflow-hidden">
        <div
          ref={listRef}
          onScroll={onScroll}
          className="halftone flex-1 space-y-3 overflow-y-auto p-4"
          aria-live="polite"
          aria-label="Mesajlar"
        >
          {status === 'loading' && (
            <div className="space-y-3">
              {[0, 1, 2].map((i) => (
                <div key={i} className="flex gap-2">
                  <Skeleton className="size-9 rounded-full" />
                  <Skeleton className="h-14 w-2/3 rounded-xl" />
                </div>
              ))}
            </div>
          )}
          {status === 'error' && (
            <p className="rounded-xl bg-card p-4 text-center font-bold">
              Mesajlar yüklenemedi. Sayfayı yenilemeyi dene.
            </p>
          )}
          {status === 'ready' && messages.length === 0 && (
            <p className="mx-auto mt-10 max-w-xs rounded-xl bg-card p-4 text-center font-bold">
              Henüz kimse konuşmadı. İlk lafı sen at! 🎤
            </p>
          )}
          {messages.map((m) => {
            const mine = m.name === name
            return (
              <div
                key={m.id}
                className={`group flex items-end gap-2 ${mine ? 'flex-row-reverse' : ''}`}
              >
                <span
                  aria-hidden
                  className={`grid size-9 shrink-0 place-items-center rounded-full border-2 border-ink font-display font-extrabold ${colorFor(m.name)}`}
                >
                  {m.name.charAt(0).toUpperCase()}
                </span>
                <div
                  className={`sticker-sm max-w-[80%] px-3 py-2 ${mine ? 'bg-lime' : 'bg-card'}`}
                >
                  <div className="flex items-baseline gap-2 text-xs">
                    <span className="font-bold">{m.name}</span>
                    <span className="text-muted-foreground">
                      {timeLabel(m.createdAt)}
                    </span>
                  </div>
                  <p className="whitespace-pre-wrap break-words">{m.body}</p>
                </div>
                {isAdmin && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-8 opacity-60 hover:opacity-100"
                    aria-label={`${m.name} mesajını sil`}
                    onClick={() => remove(m.id)}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                )}
              </div>
            )
          })}
        </div>

        <div className="border-t-[3px] border-ink bg-card p-3">
          {!nameReady ? (
            <Skeleton className="h-10 w-full" />
          ) : !name ? (
            <form
              onSubmit={saveName}
              className="flex flex-wrap items-end gap-2"
            >
              <div className="min-w-48 flex-1 space-y-1">
                <Label htmlFor="chat-name">Takma adın ne?</Label>
                <Input
                  id="chat-name"
                  value={nameDraft}
                  maxLength={24}
                  onChange={(e) => setNameDraft(e.target.value)}
                  placeholder="ör. Efsane Hakan"
                  autoComplete="nickname"
                />
              </div>
              <Button type="submit" disabled={!nameDraft.trim()}>
                Sohbete katıl
              </Button>
            </form>
          ) : (
            <form onSubmit={send} className="space-y-2">
              <div className="flex gap-2">
                <Label htmlFor="chat-text" className="sr-only">
                  Mesaj
                </Label>
                <Input
                  id="chat-text"
                  value={text}
                  maxLength={500}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="Bir şeyler yaz…"
                  autoComplete="off"
                />
                <Button
                  type="submit"
                  disabled={!text.trim() || sending}
                  aria-label="Gönder"
                >
                  {sending ? <Loader2 className="animate-spin" /> : <Send />}
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                <span className="font-bold text-foreground">{name}</span> olarak
                yazıyorsun ·{' '}
                <button
                  type="button"
                  className="underline underline-offset-2"
                  onClick={() => setName('')}
                >
                  adını değiştir
                </button>
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}
