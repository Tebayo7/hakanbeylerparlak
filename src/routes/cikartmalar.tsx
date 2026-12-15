import { createFileRoute } from '@tanstack/react-router'
import { Gallery, PageTitle } from '@/components/gallery'
import { getGallery } from '@/lib/site.functions'

export const Route = createFileRoute('/cikartmalar')({
  loader: () => getGallery({ data: { kind: 'gif' } }),
  head: () => ({
    meta: [{ title: 'GIF & Çıkartmalar · Hakan Beyler Parlak' }],
  }),
  component: Page,
})

function Page() {
  const items = Route.useLoaderData()
  return (
    <div className="mx-auto max-w-content">
      <PageTitle
        emoji="🤪"
        title="GIF & Çıkartmalar"
        sub="Grupta kullanmak için birebir. Basılı tut, indir, yapıştır."
        color="bg-bubble"
      />
      <Gallery kind="gif" items={items} />
    </div>
  )
}
