import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { KeyRound, LogOut, Save } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { PageTitle } from '@/components/gallery'
import { ImageSlot } from '@/components/image-slot'
import { Uploader } from '@/components/uploader'
import { login, logout, saveSettings } from '@/lib/upload'
import { useSite } from '@/lib/use-site'

export const Route = createFileRoute('/yonetim')({
  head: () => ({
    meta: [
      { title: 'Yönetim · Hakan Beyler Parlak' },
      { name: 'robots', content: 'noindex' },
    ],
  }),
  component: Admin,
})

function Admin() {
  const { isAdmin } = useSite()
  return (
    <div className="mx-auto max-w-content">
      <PageTitle
        emoji="👑"
        title="Yönetim"
        sub="Burası patronun odası. Değişiklikler herkese anında görünür."
        color="bg-sun"
      />
      {isAdmin ? <Dashboard /> : <LoginCard />}
    </div>
  )
}

function LoginCard() {
  const { refresh, passwordConfigured } = useSite()
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  return (
    <form
      className="sticker mx-auto max-w-md space-y-4 p-6"
      onSubmit={async (e) => {
        e.preventDefault()
        setBusy(true)
        setError(null)
        try {
          await login(password)
          await refresh()
          toast.success('Hoş geldin patron 😎')
        } catch (err) {
          setError((err as Error).message)
        } finally {
          setBusy(false)
        }
      }}
    >
      <div className="flex items-center gap-3">
        <span className="grid size-12 place-items-center rounded-xl border-[3px] border-ink bg-bubble text-white">
          <KeyRound />
        </span>
        <div>
          <h2 className="font-display text-2xl font-extrabold">
            Site sahibi girişi
          </h2>
          <p className="text-sm text-muted-foreground">
            Sadece site sahibi düzenleme yapabilir.
          </p>
        </div>
      </div>
      {!passwordConfigured && (
        <p className="rounded-lg border-2 border-ink bg-secondary p-3 text-sm">
          Yönetici şifresi henüz ayarlanmamış. Netlify panelinde{' '}
          <b>ADMIN_PASSWORD</b> ortam değişkenini ayarla.
        </p>
      )}
      <div className="space-y-2">
        <Label htmlFor="pw">Şifre</Label>
        <Input
          id="pw"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="border-2 border-ink"
          required
          aria-invalid={!!error}
        />
        {error && <p className="text-sm font-bold text-destructive">{error}</p>}
      </div>
      <Button
        type="submit"
        className="w-full"
        size="lg"
        disabled={busy || !password}
      >
        {busy ? 'Kontrol ediliyor…' : 'Giriş yap'}
      </Button>
    </form>
  )
}

function Dashboard() {
  const { settings, refresh } = useSite()
  const [form, setForm] = useState({
    siteTitle: settings.siteTitle ?? '',
    siteSubtitle: settings.siteSubtitle ?? '',
    welcomeText: settings.welcomeText ?? '',
    bgDim: settings.bgDim ?? '45',
  })
  const [saving, setSaving] = useState(false)

  async function save() {
    setSaving(true)
    try {
      await saveSettings({
        siteTitle: form.siteTitle.trim() || 'Hakan Beyler Parlak',
        siteSubtitle: form.siteSubtitle.trim(),
        welcomeText: form.welcomeText.trim(),
        bgDim: form.bgDim,
      })
      await refresh()
      toast.success('Kaydedildi. Herkes artık bunu görüyor ✅')
    } catch (err) {
      toast.error((err as Error).message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex justify-end">
        <Button
          variant="outline"
          onClick={async () => {
            await logout().catch(() => undefined)
            await refresh()
            toast('Çıkış yapıldı')
          }}
        >
          <LogOut /> Çıkış yap
        </Button>
      </div>
      <Tabs defaultValue="site" className="gap-4">
        <TabsList className="h-auto flex-wrap gap-1 rounded-xl border-[3px] border-ink bg-card p-1">
          <TabsTrigger
            value="site"
            className="rounded-lg px-4 py-2 font-bold data-[state=active]:bg-sun"
          >
            Site görünümü
          </TabsTrigger>
          <TabsTrigger
            value="upload"
            className="rounded-lg px-4 py-2 font-bold data-[state=active]:bg-sun"
          >
            İçerik yükle
          </TabsTrigger>
          <TabsTrigger
            value="games"
            className="rounded-lg px-4 py-2 font-bold data-[state=active]:bg-sun"
          >
            Oyun görselleri
          </TabsTrigger>
        </TabsList>

        <TabsContent value="site">
          <div className="grid gap-5 lg:grid-cols-2">
            <div className="sticker space-y-4 p-5">
              <h2 className="font-display text-2xl font-extrabold">Yazılar</h2>
              <div className="space-y-2">
                <Label htmlFor="title">Site adı</Label>
                <Input
                  id="title"
                  className="border-2 border-ink"
                  maxLength={80}
                  value={form.siteTitle}
                  onChange={(e) =>
                    setForm({ ...form, siteTitle: e.target.value })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="sub">Slogan</Label>
                <Input
                  id="sub"
                  className="border-2 border-ink"
                  maxLength={140}
                  value={form.siteSubtitle}
                  onChange={(e) =>
                    setForm({ ...form, siteSubtitle: e.target.value })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="welcome">Karşılama yazısı</Label>
                <Textarea
                  id="welcome"
                  rows={5}
                  className="border-2 border-ink"
                  maxLength={1500}
                  value={form.welcomeText}
                  onChange={(e) =>
                    setForm({ ...form, welcomeText: e.target.value })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="dim">Arka plan karartma: %{form.bgDim}</Label>
                <input
                  id="dim"
                  type="range"
                  min={0}
                  max={90}
                  step={5}
                  value={form.bgDim}
                  onChange={(e) => setForm({ ...form, bgDim: e.target.value })}
                  className="w-full accent-[var(--bubble)]"
                />
                <p className="text-xs text-muted-foreground">
                  Fotoğraf çok parlaksa yazılar okunsun diye biraz karart.
                </p>
              </div>
              <Button onClick={() => void save()} disabled={saving}>
                <Save /> {saving ? 'Kaydediliyor…' : 'Kaydet'}
              </Button>
            </div>
            <div className="space-y-4">
              <div className="sticker space-y-3 p-5">
                <h2 className="font-display text-2xl font-extrabold">
                  Arka plan fotoğrafı
                </h2>
                <p className="text-sm text-muted-foreground">
                  Tüm sayfaların arkasında görünür. Yatay ve büyük bir fotoğraf
                  en iyisi.
                </p>
                <ImageSlot
                  settingKey="bgImage"
                  label="Site arka planı"
                  maxSide={2400}
                  preview="wide"
                />
              </div>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="upload">
          <div className="grid gap-5 lg:grid-cols-3">
            {(
              [
                ['photo', '📸 Fotoğraflar'],
                ['video', '🎬 Videolar'],
                ['gif', '🤪 GIF & Çıkartmalar'],
              ] as const
            ).map(([kind, title]) => (
              <div key={kind} className="sticker space-y-3 p-4">
                <h2 className="font-display text-xl font-extrabold">{title}</h2>
                <Uploader kind={kind} onDone={() => void refresh()} />
              </div>
            ))}
          </div>
          <p className="mt-4 rounded-xl bg-card/90 p-3 text-sm">
            İpucu: Bir şeyi silmek için ilgili bölümün sayfasına git; giriş
            yaptığın için her kartta çöp kutusu düğmesi görünür.
          </p>
        </TabsContent>

        <TabsContent value="games">
          <div className="grid gap-5 lg:grid-cols-2">
            <div className="sticker space-y-3 p-5">
              <h2 className="font-display text-2xl font-extrabold">
                🪽 Uçan Kafa
              </h2>
              <ImageSlot
                settingKey="flappyBird"
                label="Uçan karakter"
                hint="Kare bir yüz fotoğrafı ya da arka planı şeffaf PNG."
                maxSide={256}
              />
              <ImageSlot
                settingKey="flappyPipe"
                label="Boru resmi"
                hint="Borunun boyuna esnetilir; üstteki boru ters çevrilir."
                maxSide={600}
                preview="tall"
              />
              <ImageSlot
                settingKey="flappyBg"
                label="Oyun arka planı"
                hint="Dikey fotoğraflar daha iyi durur."
                maxSide={1200}
                preview="tall"
              />
            </div>
            <div className="sticker space-y-3 p-5">
              <h2 className="font-display text-2xl font-extrabold">
                🥊 Stres Kuklası
              </h2>
              <ImageSlot
                settingKey="buddyFace"
                label="Kuklanın yüzü"
                hint="Yüzü ortalanmış kare bir fotoğraf seç."
                maxSide={512}
              />
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}
