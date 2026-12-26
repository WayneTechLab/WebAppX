import { AppLink } from '@/components/navigation/AppLink'

const sections = [
  { title: 'Reusable starter pages', description: 'Adapt the included pages and navigation to your product.' },
  { title: 'Firebase-ready configuration', description: 'Test sign-in and data access locally with Firebase emulators.' },
  { title: 'Unified account levels', description: 'Use the same role definitions across staff and customer views.' },
  { title: 'Documented setup process', description: 'Follow the setup guide from your first local session through release checks.' },
]

export function HomePage() {
  return (
    <>
      <section data-snap-label="Overview" className="mx-auto max-w-6xl px-4 py-16 sm:py-24">
        <div className="max-w-3xl">
        <p className="text-sm font-semibold uppercase tracking-wide text-neutral-600">
          Your app starts here
        </p>
        <h1 className="mt-4 text-4xl font-bold tracking-tight text-neutral-950 sm:text-6xl">
          WebAppX
        </h1>
        <p className="mt-6 text-lg leading-8 text-neutral-600">
          Template provided by Wayne Tech Lab LLC. Start with React, Firebase
          and account-free HR, CMS and CRM workspaces. Customize your pages
          locally with SYSTEMX LAN, then review and test before release.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <AppLink
            to="/docs"
            className="rounded-md bg-neutral-950 px-5 py-3 text-sm font-semibold text-white hover:bg-neutral-800"
          >
            Read docs
          </AppLink>
          <AppLink
            to="/portals"
            className="rounded-md border border-neutral-300 px-5 py-3 text-sm font-semibold text-neutral-800 hover:bg-neutral-100"
          >
            Explore demo portals
          </AppLink>
          <AppLink
            to="/about"
            className="rounded-md border border-neutral-300 px-5 py-3 text-sm font-semibold text-neutral-800 hover:bg-neutral-100"
          >
            About template
          </AppLink>
          <AppLink
            to="/login"
            className="rounded-md border border-neutral-300 px-5 py-3 text-sm font-semibold text-neutral-800 hover:bg-neutral-100"
          >
            Unified Login
          </AppLink>
        </div>
        </div>
      </section>

      <section data-snap-label="Included" className="mx-auto max-w-6xl px-4 py-12 sm:py-16">
        <div className="border-y border-neutral-200 py-10">
          <p className="text-sm font-semibold uppercase tracking-wide text-neutral-600">Included</p>
          <h2 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">Build pages. Test portals. Make it yours.</h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {sections.map(({ title, description }) => (
              <div key={title} className="border border-neutral-200 bg-white p-6">
                <h3 className="text-base font-semibold text-neutral-950">{title}</h3>
                <p className="mt-3 text-sm leading-6 text-neutral-600">
                  {description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section data-snap-label="Start here" className="mx-auto max-w-6xl px-4 py-12 sm:py-16">
        <div className="max-w-3xl border-l-4 border-neutral-950 pl-6">
          <p className="text-sm font-semibold uppercase tracking-wide text-neutral-600">Start here</p>
          <h2 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">
            Find your way around WebAppX
          </h2>
          <p className="mt-4 leading-7 text-neutral-600">
            Use the page menu to jump between sections or the site menu to open another page.
            The lower controls open the Help desk and accessibility settings.
          </p>
        </div>
      </section>
    </>
  )
}
