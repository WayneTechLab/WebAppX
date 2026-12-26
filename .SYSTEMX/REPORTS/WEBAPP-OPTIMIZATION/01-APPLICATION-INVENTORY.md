# 01 · WebAppX application inventory

WebAppX 3.4.0 is a reusable React application with public information pages, a Help desk, account-free portal demonstrations and shells for Firebase-backed accounts. Wayne Tech Lab LLC provides the template. No production or staging domain has been selected. The audit used local loopback servers and synthetic records. An example origin used for build checks does not identify a deployment.

## Application routes

[Route inventory](route-list.json) lists **163 distinct application paths**. Each dynamic pattern has one concrete example from the synthetic company fixture. The `indexable` field indicates eligibility **after** configuring a public origin. Keep the unconfigured template out of search. A visible sign-in prompt on a protected path does not imply access to records.

| Surface | Paths | Audience and search policy |
| --- | ---: | --- |
| Main pages, docs, support, policies and updates | 14 | Public. Eligible for indexing with a configured origin |
| Portal directory and HR introduction | 2 | Public, excluded from search |
| Sign-in | 1 | Public authentication entry, excluded |
| Staff dashboard | 1 | Administrative, excluded |
| Forbidden, server error and offline examples | 3 | System states, excluded |
| CMS and CRM demos | 2 | Exact entry paths, fictional data, excluded |
| HR demo root and SDK preview | 2 | Public mock entry points, excluded |
| HR demo pages | 69 | Fictional records, simulated roles, excluded |
| Protected HR pages | 69 | Authenticated shells, including 35 management pages, excluded |

The 14 public candidates are `/`, `/about`, `/services`, `/features`, `/docs`, `/faq`, `/support`, `/contact`, `/social`, `/security`, `/accessibility`, `/privacy`, `/terms` and `/changelog`. Search exclusion is independent of authorization.

### Dynamic matching and navigation

- The 64 portable HR records and five host extensions give 35 management, 18 employee, 10 manager and six contractor routes per family. The extensions add employee and manager requests plus three activity pages.
- Both management families have six dynamic suffixes. Employee details use `employees/:employeeId` with optional `/onboarding` or `/compensation`. Contractor details use `contractors/:contractorId` with optional `/onboarding`. Payroll details use `payroll/:payrollId`. Static history wins over the payroll parameter. Matching accepts decoded letters, digits, underscores and hyphens. The demo resolver also rejects reserved prototype keys.
- The HR demo root opens the management workspace in place. It is an alias and does not issue a redirect. The SDK preview has its own entry and requires the Vite development server for simulated provider actions. CMS and CRM switch internal views without registering more deep links.
- The router matches case-sensitive pathnames and trims trailing slashes. Query strings and fragments do not create new inventory entries. Browser history, unsaved-work guards, destination focus and in-page links use the navigation driver. Switching portals can restore the last supported location for that session.
- Unknown demo descendants display an unavailable-page message with recovery links. Other unknown app paths use the general missing-page view. The explicit forbidden, server error and offline pages demonstrate UI states. Their names alone do not establish HTTP status codes. The baseline hosting catch-all served the app shell for unknown paths. See the SEO audit for the revised HTTP checks.

## Identity, data and services

| Boundary | Observed implementation |
| --- | --- |
| Web client | React and React DOM 19.2.7, TypeScript 5.9.3, Vite 8.1.7, Tailwind CSS 4.3.0 and Lucide React 0.484.0. The project specifies Node 24 or newer and npm 11.11.0. Versions reflect the baseline lockfile. |
| Delivery | Vite builds static files in `dist`. Firebase Hosting configuration declares headers and rewrites. Firestore and Storage have separate rules. The optional model endpoint uses a Firebase function. No website deployment took place for this inventory. |
| Authentication | Firebase SDK 12.19.0. Unconfigured builds have no sign-in service. The local emulator allows email/password sign-in, local account creation and sign-out. Google, email links, custom tokens and enterprise identity providers require separately configured services. Sign-in updates the page in place. |
| Access | Staff surfaces check level 4/5 capabilities. The protected HR shells require a session and check management access separately. They offer sign-in or demo links. Real records still require trusted tenant membership and server-side authorization. Demo roles grant no account privileges. |
| Portal data | HR, CMS and CRM operate on fictional browser state. The directory supports local backup and recovery. The Gusto Embedded SDK 0.56.6 preview uses bounded local session, employee, onboarding and payroll operations. Its development middleware accepts selected GET, POST and PUT operations. The mock is separate from live provider services. |
| Help desk | A local FAQ and the optional WebAppXai runtime use different data sources. The production asset gateway accepts pinned GET requests, checks identity and asset integrity, and sets private, no-store responses. Development research access is separately configured. The template carries no private model weights. |
| LAN | The development proxy connects to the local builder and status service. Its controls and development mock handlers fall outside the public application route count. The production build checks for leaked builder artifacts. |

## Presentation at baseline

- English content uses left-to-right layout, US currency formatting, a system font stack, neutral surfaces and a white W on a dark square. The previous purple lightning favicon differed from the navigation mark. The social page linked to the company, GitHub repository and documentation. No additional official social account was assumed.
- Shared CSS and portal tokens control type size, spacing, emphasis, surfaces and focus. Responsive rules include the 360 px Help desk label and the 40, 48, 64 and 80 rem layout thresholds. The accessibility panel already offered text sizing, spacing, contrast, motion and reset controls.
- The original HTML shared a title, description, basic Open Graph tags and permissive robots directives. It lacked a sitemap, app manifest and service worker. No analytics initialization, advertising tag or consent banner was identified in the baseline application source. Browser and storage evidence belongs in the privacy report.

## Reconciliation

The inventory was checked against the switch in `src/router.tsx`, the portal registry and resolver, the HR catalog and the HR model. The test suite's TypeScript loader resolved all **138 of 138** paired HR examples back to their expected route patterns, and all 163 example paths were unique. The portal registry test file passed **13 of 13** checks. These are source and resolver checks. Browser coverage and HTTP behavior are reported separately.
