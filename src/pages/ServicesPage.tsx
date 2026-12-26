import { AppLink } from '@/components/navigation/AppLink'

const services = [
  { title: 'Template setup', description: 'Install the pinned dependencies and run the app locally before connecting any services.' },
  { title: 'Page scaffolding', description: 'Build on the existing pages, reuse navigation and adapt the layout to your content.' },
  { title: 'Firebase configuration', description: 'Test sign-in and data access with the local emulators before choosing a Firebase project.' },
  { title: 'Deployment preparation', description: 'Check the production build, review access rules and confirm the target project before release.' },
]

export function ServicesPage() {
  return (
    <section className="mx-auto max-w-5xl px-4 py-16">
      <p className="text-sm font-semibold uppercase tracking-wide text-neutral-600">
        Services
      </p>
      <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
        What you can build with WebAppX
      </h1>
      <p className="mt-5 max-w-3xl text-lg leading-8 text-neutral-600">
        Start with a local website and add sign-in and data storage as your project grows.
      </p>
      <div className="mt-10 grid gap-4 sm:grid-cols-2">
        {services.map(({ title, description }) => (
          <div key={title} className="border border-neutral-200 p-5">
            <h2 className="font-semibold">{title}</h2>
            <p className="mt-2 text-sm leading-6 text-neutral-600">{description}</p>
          </div>
        ))}
      </div>
      <AppLink to="/docs" className="mt-8 inline-flex min-h-11 items-center rounded-md bg-neutral-950 px-5 py-3 text-sm font-semibold text-white hover:bg-neutral-800">
        Open setup documentation
      </AppLink>
    </section>
  )
}
