import { useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  BookOpen,
  BriefcaseBusiness,
  CircleHelp,
  Home,
  Info,
  LifeBuoy,
  LockKeyhole,
  LogIn,
  Mail,
  Menu,
  Share2,
  ShieldCheck,
  Sparkles,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react'
import { AppLink } from '@/components/navigation/AppLink'
import { isActivePath } from '@/lib/navigation'
import { siteControls } from '@/config/siteControls'

type NavigationItem = {
  to: string
  label: string
  description: string
  icon: LucideIcon
  end?: boolean
}

const primaryLinks: NavigationItem[] = [
  { to: '/', label: 'Home', description: 'Template overview', icon: Home, end: true },
  { to: '/about', label: 'About', description: 'About this template', icon: Info },
  { to: '/contact', label: 'Contact', description: 'Contact and support', icon: Mail },
  { to: '/social', label: 'Social', description: 'Public project links', icon: Share2 },
]

const publicPageLinks: NavigationItem[] = [
  { to: '/portals', label: 'Template Portals', description: 'Account-free HR, CMS and CRM workspaces', icon: BriefcaseBusiness },
  { to: '/hr', label: 'People & HR', description: 'Standard portals and synthetic Gusto preview', icon: Users },
  { to: '/services', label: 'Services', description: 'Template services and capabilities', icon: BriefcaseBusiness },
  { to: '/features', label: 'Features', description: 'Template capabilities', icon: Sparkles },
  { to: '/docs', label: 'Docs', description: 'Setup and operating guides', icon: BookOpen },
  { to: '/faq', label: 'FAQ', description: 'Common template questions', icon: CircleHelp },
  { to: '/support', label: 'Support', description: 'Help and troubleshooting', icon: LifeBuoy },
  { to: '/security', label: 'Security', description: 'Security starting points', icon: LockKeyhole },
]

const staffLinks: NavigationItem[] = [
  { to: '/admin/hr', label: 'HR Management', description: 'Protected HR adoption and provider boundary', icon: Users },
  { to: '/employee', label: 'Employee Portal', description: 'Authenticated employee self-service boundary', icon: Users },
  { to: '/manager/hr', label: 'Manager Portal', description: 'Authenticated team management boundary', icon: Users },
  { to: '/contractor', label: 'Contractor Portal', description: 'Authenticated contractor self-service boundary', icon: Users },
  {
    to: '/admin',
    label: 'Admin Dashboard',
    description: 'Protected Level 4 / 5 staff area',
    icon: ShieldCheck,
  },
]

type NavbarProps = {
  currentPath: string
}

export function Navbar({ currentPath }: NavbarProps) {
  const [openPath, setOpenPath] = useState<string | null>(null)
  const open = openPath === currentPath
  const drawerRef = useRef<HTMLDialogElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)

  function dismiss() {
    drawerRef.current?.close()
    setOpenPath(null)
    triggerRef.current?.focus({ preventScroll: true })
  }

  useLayoutEffect(() => {
    const drawer = drawerRef.current
    if (!open || !drawer) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    drawer.showModal()
    drawer.querySelector('a')?.focus({ preventScroll: true })
    return () => {
      drawer.close()
      document.body.style.overflow = previousOverflow
    }
  }, [open])

  const linkClass = (isActive: boolean) =>
    `rounded-md px-3 py-2 text-sm font-medium transition-colors ${
      isActive
        ? 'bg-neutral-950 text-white'
        : 'text-neutral-600 hover:bg-neutral-100 hover:text-neutral-950'
    }`

  const activePrimaryLink = primaryLinks.find((link) =>
    isActivePath(currentPath, link.to, link.end),
  )

  const navigationOverlay =
    open && typeof document !== 'undefined'
      ? createPortal(
          <dialog
            ref={drawerRef}
            id="wtl-site-navigation"
            aria-label="Site navigation"
            className="fixed inset-y-0 left-auto right-0 m-0 h-dvh max-h-none w-full max-w-sm overflow-y-auto overscroll-contain border-l border-neutral-200 bg-white px-5 text-neutral-950 shadow-2xl backdrop:bg-neutral-950/45 backdrop:backdrop-blur-sm"
            onCancel={dismiss}
            onClick={(event) => {
              if (event.target === event.currentTarget && event.clientX < event.currentTarget.getBoundingClientRect().left) dismiss()
            }}
            onKeyDown={(event) => {
              if (event.key !== 'Tab') return
              const controls = event.currentTarget.querySelectorAll<HTMLElement>('button, a[href]')
              const first = controls[0]
              const last = controls[controls.length - 1]
              if (event.shiftKey ? event.target === first : event.target === last) {
                event.preventDefault()
                const next = event.shiftKey ? last : first
                next.focus()
              }
            }}
          >
            <div className="sticky top-0 z-20 flex items-center justify-between gap-3 bg-white py-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-neutral-600">Site navigation</p>
              <button
                type="button"
                aria-label="Close site navigation"
                className="grid min-h-11 min-w-11 place-items-center rounded-full bg-neutral-950 text-white hover:bg-neutral-800"
                onClick={dismiss}
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <div className="flex min-h-0 flex-1 flex-col">
              <nav aria-label="Primary navigation" className="mt-4">
                <div className="grid grid-cols-2 gap-2 min-[380px]:grid-cols-4">
                  {primaryLinks.map((link) => {
                    const active = isActivePath(currentPath, link.to, link.end)
                    const Icon = link.icon
                    return (
                      <AppLink
                        key={link.to}
                        to={link.to}
                        aria-current={active ? 'page' : undefined}
                        aria-label={`${link.label}: ${link.description}`}
                        title={link.label}
                        className={`flex min-h-16 min-w-0 flex-col items-center justify-center gap-1 rounded-md transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950 ${
                          active
                            ? 'bg-neutral-950 text-white'
                            : 'text-neutral-600 hover:bg-neutral-100 hover:text-neutral-950'
                        }`}
                        onClick={() => setOpenPath(null)}
                      >
                        <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                        <span className="text-xs font-medium">
                          {link.label}
                        </span>
                      </AppLink>
                    )
                  })}
                </div>
                {activePrimaryLink && (
                  <p className="mt-3 text-sm text-neutral-600">
                    <span className="font-semibold text-neutral-950">{activePrimaryLink.label}</span>
                    <span aria-hidden="true"> · </span>
                    {activePrimaryLink.description}
                  </p>
                )}
              </nav>

              <section aria-labelledby="public-pages-heading" className="mt-6 border-t border-neutral-200 pt-5">
                <p id="public-pages-heading" className="text-xs font-semibold uppercase tracking-wide text-neutral-600">
                  Public pages
                </p>
                <nav aria-label="Public pages" className="mt-3 grid gap-1">
                  {publicPageLinks.map((link) => {
                    const active = isActivePath(currentPath, link.to, link.end)
                    const Icon = link.icon
                    return (
                      <AppLink
                        key={link.to}
                        to={link.to}
                        aria-current={active ? 'page' : undefined}
                        className={linkClass(active) + ' flex items-center gap-3'}
                        onClick={() => setOpenPath(null)}
                      >
                        <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                        <span className="min-w-0">
                          <span className="block">{link.label}</span>
                          <span className={active ? 'block text-xs font-normal text-neutral-300' : 'block text-xs font-normal text-neutral-600'}>
                            {link.description}
                          </span>
                        </span>
                      </AppLink>
                    )
                  })}
                </nav>
              </section>

              <section aria-labelledby="staff-navigation-heading" className="mt-8 border-t border-neutral-200 pt-5">
                <p id="staff-navigation-heading" className="text-xs font-semibold uppercase tracking-wide text-neutral-600">
                  Staff administration
                </p>
                <p className="mt-1 text-xs leading-5 text-neutral-600">
                  Level 4 / 5 access is claim-gated.
                </p>
                <nav aria-label="Level 4 and 5 administration" className="mt-3 grid gap-1">
                  {staffLinks.map((link) => {
                    const active = isActivePath(currentPath, link.to, link.end)
                    const Icon = link.icon
                    return (
                      <AppLink
                        key={link.to}
                        to={link.to}
                        aria-current={active ? 'page' : undefined}
                        className={linkClass(active) + ' flex items-center gap-3'}
                        onClick={() => setOpenPath(null)}
                      >
                        <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                        <span className="min-w-0">
                          <span className="block">{link.label}</span>
                          <span className={active ? 'block text-xs font-normal text-neutral-300' : 'block text-xs font-normal text-neutral-600'}>
                            {link.description}
                          </span>
                        </span>
                      </AppLink>
                    )
                  })}
                </nav>
              </section>

              <div className="mt-auto pt-8">
                <div className="border-t border-neutral-200 pt-5">
                  <p className="text-xs font-semibold uppercase tracking-wide text-neutral-600">Portal</p>
                  <AppLink
                    to="/login"
                    aria-current={isActivePath(currentPath, '/login') ? 'page' : undefined}
                    className={linkClass(isActivePath(currentPath, '/login')) + ' mt-3 flex min-h-14 w-full items-center gap-3 border border-neutral-200 px-4'}
                    onClick={() => setOpenPath(null)}
                  >
                    <LogIn className="h-5 w-5 shrink-0" aria-hidden="true" />
                    <span className="min-w-0">
                      <span className="block">Login Portal</span>
                      <span className={isActivePath(currentPath, '/login') ? 'block text-xs font-normal text-neutral-300' : 'block text-xs font-normal text-neutral-600'}>
                        Unified Login
                      </span>
                    </span>
                  </AppLink>
                </div>
                <p className="mt-6 border-t border-neutral-200 pt-4 text-xs leading-5 text-neutral-600">
                  WebAppX · .SYSTEMX Forever WebApp<br />
                  Provided by Wayne Tech Lab LLC.
                </p>
              </div>
            </div>
          </dialog>,
          document.body,
        )
      : null

  return (
    <>
      <a href="#content" className="sr-only focus:not-sr-only focus:fixed focus:left-1/2 focus:-translate-x-1/2 focus:top-3 focus:z-[80] focus:rounded-md focus:bg-neutral-950 focus:px-2 focus:py-2 focus:text-sm focus:text-white">
        Skip to main content
      </a>
      <header
        className="sticky top-0 z-30 border-b border-neutral-200 bg-white/95 backdrop-blur"
        {...(import.meta.env.DEV
          ? {
              'data-systemx-component': 'Site Header',
              'data-systemx-source': 'src/components/layout/Navbar.tsx',
              'data-systemx-reusable': 'global',
            }
          : {})}
      >
        <nav aria-label="Brand" className="mx-auto flex min-h-16 max-w-6xl items-center justify-between gap-2 px-4 py-3 pr-18 sm:pr-20">
          <AppLink to="/" className="flex min-w-0 items-center gap-2 font-bold">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded border border-neutral-950 bg-neutral-950 text-xs font-semibold text-white">
              W
            </span>
            <span className="truncate">WebAppX</span>
          </AppLink>
        </nav>
      </header>

      {siteControls.siteNavigation && (
        <button
          ref={triggerRef}
          type="button"
          className="fixed right-3 top-2.5 z-[72] inline-flex min-h-11 min-w-11 items-center justify-center rounded-full bg-neutral-950 text-white shadow-lg transition hover:bg-neutral-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950 sm:right-4"
          aria-controls={open ? 'wtl-site-navigation' : undefined}
          aria-expanded={open}
          aria-haspopup="dialog"
          aria-label="Open site navigation"
          onClick={() => setOpenPath(open ? null : currentPath)}
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>
      )}

      {navigationOverlay}
    </>
  )
}
