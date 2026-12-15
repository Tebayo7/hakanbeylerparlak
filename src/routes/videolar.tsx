import { createFileRoute } from '@tanstack/react-router'
import { Gallery, PageTitle } from '@/components/gallery'
import { getGallery } from '@/lib/site.functions'

export const Route = createFileRoute('/videolar')({
  loader: () => getGallery({ data: { kind: 'video' } }),
  head: () => ({ meta: [{ title: 'Videolar · Hakan Beyler Parlak' }] }),
  component: Page,
})

function Page() {
  const items = Route.useLoaderData()
  return (
    <div className="mx-auto max-w-content">
      <PageTitle
        emoji="🎬"
        title="Videolar"
        sub="Tekrar tekrar izlenecek efsane anlar."
        color="bg-sky"
      />
      <Gallery kind="video" items={items} />
    </div>
  )
}
