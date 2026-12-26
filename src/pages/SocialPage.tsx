import { useState } from 'react'
import { ArrowUpRight, BookOpen, Github, Globe2, Share2 } from 'lucide-react'

const repository = 'https://github.com/WayneTechLab/WebAppX'

const publicLinks = [
  {
    label: 'WayneTechLab.com',
    description: 'Company and product home for Wayne Tech Lab LLC.',
    href: 'https://WayneTechLab.com',
    icon: Globe2,
  },
  {
    label: 'GitHub template',
    description: 'Source code and release history for WebAppX.',
    href: repository,
    icon: Github,
  },
  {
    label: 'Template Wiki',
    description: 'Detailed setup, SYSTEMX, LAN, and contribution documentation.',
    href: 'https://github.com/WayneTechLab/WebAppX/wiki',
    icon: BookOpen,
  },
]

export function SocialPage() {
  const [status, setStatus] = useState('')

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(repository)
      setStatus('Repository link copied.')
    } catch {
      setStatus('Select the address above and copy it manually.')
    }
  }

  async function share() {
    try {
      await navigator.share({ title: 'WebAppX', url: repository })
      setStatus('Share dialog closed.')
    } catch (error) {
      setStatus(error instanceof DOMException && error.name === 'AbortError'
        ? 'Sharing canceled.'
        : 'Sharing is unavailable. Use Copy link instead.')
    }
  }

  return (
    <section data-snap-label="Social" className="mx-auto max-w-6xl px-4 py-16 sm:py-24">
      <div className="max-w-3xl">
        <p className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-neutral-600">
          <Share2 className="h-4 w-4" aria-hidden="true" />
          Social and public links
        </p>
        <h1 className="mt-4 text-3xl font-bold tracking-tight text-neutral-950 sm:text-5xl">
          Share WebAppX
        </h1>
        <p className="mt-5 text-lg leading-8 text-neutral-600">
          Share the public template repository or visit the company and project links below.
        </p>
      </div>

      <div className="mt-6">
        <p className="select-all break-all text-sm text-neutral-700">{repository}</p>
        <div className="mt-3 flex flex-wrap gap-3">
          <button type="button" onClick={copyLink} className="min-h-11 rounded-md bg-neutral-950 px-5 py-2 text-sm font-semibold text-white hover:bg-neutral-800">
            Copy link
          </button>
          {typeof navigator.share === 'function' && (
            <button type="button" onClick={share} className="min-h-11 rounded-md border border-neutral-500 px-5 py-2 text-sm font-semibold hover:bg-neutral-100">
              Share repository
            </button>
          )}
        </div>
        <p className="mt-2 min-h-6 text-sm text-neutral-700" role="status">{status}</p>
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-3">
        {publicLinks.map((link) => {
          const Icon = link.icon
          return (
            <a
              key={link.href}
              href={link.href}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex min-h-48 min-w-0 [overflow-wrap:anywhere] flex-col justify-between border border-neutral-200 bg-white p-6 transition hover:border-neutral-950 hover:shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950"
            >
              <div>
                <span className="grid h-11 w-11 place-items-center rounded-full bg-neutral-950 text-white">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <h2 className="mt-6 text-xl font-semibold text-neutral-950">{link.label}</h2>
                <p className="mt-2 text-sm leading-6 text-neutral-600">{link.description}</p>
              </div>
              <span className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-neutral-950">
                Opens in a new tab
                <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
              </span>
            </a>
          )
        })}
      </div>
    </section>
  )
}
