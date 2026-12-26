// The public allowlist is shared by the HTML build, sitemap and client navigation.
// Home fields remain editable through the existing adoption workflow.
export interface HomeMetadata {
  title: string
  description: string
  shareTitle: string
  shareDescription: string
  origin: string
}

const pages: Record<string, [string, string]> = {
  '/about': ['About the WebAppX starter and its technology stack', 'Learn what Wayne Tech Lab includes in WebAppX, from React and TypeScript to local setup tools, Firebase integration and a neutral visual style.'],
  '/services': ['Project setup and delivery options · WebAppX', 'Explore the steps in a WebAppX project, including template setup, creating pages, connecting Firebase and preparing for a reviewed release.'],
  '/docs': ['WebAppX documentation and local setup guide', 'Start a local WebAppX session, review developer prerequisites and explore the demo portals. Find setup instructions and links to the project wiki.'],
  '/contact': ['Try the WebAppX contact form locally', 'Preview the contact form and check its fields using sample details. This WebAppX demo does not send your message to an inbox or a support team.'],
  '/social': ['WebAppX project links, source code and wiki', 'Visit Wayne Tech Lab, browse the WebAppX source repository and find the project wiki for setup, local development and contribution instructions.'],
  '/features': ['WebAppX features for building a web application', 'Explore the reusable page layout, accessible navigation, Firebase integration and local SYSTEMX tools that come with the WebAppX template.'],
  '/faq': ['Frequently asked questions about using WebAppX', 'Find answers about starting a WebAppX project, choosing a backend, using SYSTEMX locally and preparing your own application for deployment.'],
  '/support': ['WebAppX troubleshooting and support guide', 'Check your local services, collect steps to reproduce a problem and find the WebAppX project documentation before asking for technical support.'],
  '/security': ['Security and access controls in WebAppX', 'Review how to handle credentials, restrict data access, check a deployment target and report security concerns when adopting the WebAppX template.'],
  '/accessibility': ['Accessibility and reading controls · WebAppX', 'Learn about keyboard navigation, visible focus, page structure and reading preferences. Review the accessibility checks to make before launch.'],
  '/privacy': ['Privacy and data choices in the WebAppX template', 'Review how WebAppX uses browser storage and what to consider when preparing a project privacy notice for your users, services and jurisdiction.'],
  '/terms': ['Preparing terms of use for your WebAppX project', 'Review the service rules, user responsibilities, ownership and other decisions to discuss with your advisers before publishing terms for your app.'],
  '/changelog': ['Changes to the WebAppX application template', 'Review the WebAppX template baseline and find the project history for changes to the public app, local tooling and development workflows.'],
}
export const publicPaths = ['/', ...Object.keys(pages)]
export const otherPages: Record<string, string> = {
  '/login': 'Sign in', '/admin': 'Administration', '/403': 'Access denied',
  '/500': 'Server error', '/offline': 'Offline', '/portals': 'Demo portals',
  '/hr': 'People operations', '/hr/demo': 'HR demo', '/hr/demo/sdk': 'Gusto SDK preview',
  '/cms/demo': 'Content management demo', '/crm/demo': 'Customer relationships demo',
}

export function pageMetadata(path: string, home: HomeMetadata) {
  const isPublic = publicPaths.includes(path)
  const url = isPublic && home.origin ? home.origin + path : ''
  const [title, description] = path === '/' ? [home.title, home.description] :
    pages[path] ?? [(otherPages[path] ?? (/^\/(admin\/hr|hr\/demo|employee|manager\/hr|contractor)(\/|$)/.test(path)
      ? 'People workspace' : 'Page not found')) + ' · WebAppX', 'Return to the WebAppX home page or open the project documentation for help.']
  const tags: Record<string, string> = { description, robots: url ? 'index,follow' : 'noindex,nofollow' }
  if (isPublic) {
    const cardTitle = path === '/' ? home.shareTitle : title
    const cardDescription = path === '/' ? home.shareDescription : description
    const image = home.origin + '/social/' + (path.slice(1) || 'home') + '.png'
    Object.assign(tags, {
      'og:title': cardTitle, 'og:description': cardDescription, 'og:type': 'website',
      'og:site_name': 'WebAppX', 'og:locale': 'en_US', 'og:image': image,
      'og:image:width': '1200', 'og:image:height': '630', 'og:image:type': 'image/png',
      'og:image:alt': cardTitle, 'twitter:card': 'summary_large_image',
      'twitter:title': cardTitle, 'twitter:description': cardDescription,
      'twitter:image': image, 'twitter:image:alt': cardTitle,
    })
    if (url) Object.assign(tags, { 'og:url': url, 'og:image:secure_url': image })
  }
  const schema = url ? {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'WebSite', '@id': home.origin + '/#site', url: home.origin + '/', name: 'WebAppX', inLanguage: 'en-US' },
      { '@type': 'WebPage', '@id': url + '#page', url, name: title, description, inLanguage: 'en-US',
        isPartOf: { '@id': home.origin + '/#site' } },
    ],
  } : null
  return { title, tags, url, schema }
}

let home: HomeMetadata | undefined
export function updatePageMetadata(path: string) {
  const source = document.getElementById('route-source')
  // The development server starts with the home metadata in index.html.
  const value = (selector: string) => document.head.querySelector<HTMLMetaElement>(selector)?.content ?? ''
  home ??= source ? JSON.parse(source.textContent ?? '{}') as HomeMetadata : {
    title: document.title, description: value('[name="description"]'),
    shareTitle: value('[property="og:title"]'), shareDescription: value('[property="og:description"]'), origin: '',
  }
  const { title, tags, url, schema } = pageMetadata(path, home)
  document.head.querySelectorAll('[data-route]').forEach(element => element.remove())
  function add<K extends keyof HTMLElementTagNameMap>(tag: K, attributes: Record<string, string>, text = '') {
    const element = document.createElement(tag)
    element.dataset.route = ''
    for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value)
    element.textContent = text
    document.head.append(element)
  }
  add('title', {}, title)
  for (const [key, content] of Object.entries(tags)) add('meta', { [key.startsWith('og:') ? 'property' : 'name']: key, content })
  if (url) add('link', { rel: 'canonical', href: url })
  if (schema) add('script', { type: 'application/ld+json' }, JSON.stringify(schema))
}
