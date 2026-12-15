import { createFileRoute } from '@tanstack/react-router'
import { Gallery, PageTitle } from '@/components/gallery'
import { getGallery } from '@/lib/site.functions'

export const Route = createFileRoute('/fotograflar')({
  loader: () => getGallery({ data: { kind: 'photo' } }),
  head: () => ({ meta: [{ title: 'Fotoğraflar · Hakan Beyler Parlak' }] }),
  component: Page,
})

function Page() {
  const items = Route.useLoaderData()
  return (
    <div className="mx-auto max-w-content">
      <PageTitle
        emoji="📸"
        title="Fotoğraflar"
        sub="Albümün en tehlikeli sayfaları. Bak, gül, indir."
        color="bg-sun"
      />
      <Gallery kind="photo" items={items} />
    </div>
  )
}
