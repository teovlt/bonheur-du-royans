# Le Bonheur du Royans

The website of Le Bonheur du Royans: three A-frame chalets, a house with a pool and guest rooms in the Royans, at the
foot of the Vercors. Built from [JSXpress](https://github.com/teovlt/JSXpress): a React front-end and an Express +
MongoDB API that ship as **one Docker stack**.

- public pages in French: home, `/chalets`, `/maison`, `/chambres`, `/tarifs`, `/reserver`, legal pages, a real 404;
- a booking request form with a calendar and the price of the stay: the owners get it by email and confirm it themselves;
- a back office at `/admin`: requests, calendar, prices, practical details and accounts for the owners, legal information and backups for the dev.

## To complete before going live

In the back office, by the owners:

- **Tarifs**: the dates of the seasons, the prices, the extras. Until then the site says "Tarif sur demande".
- **Infos pratiques**: arrival and departure times, pets. An empty answer is left out of the site.

By the developer:

- **Infos légales** (publisher, SIRET, host), in the back office.
- **Emails**: `RESEND_API_KEY`, `MAIL_FROM` and `CONTACT_EMAIL`. Without them the owners are not told about a request:
  they only see it in **Demandes**.
- **Family photo**: the "Photo de la famille" block in [`src/pages/Home/index.tsx`](src/pages/Home/index.tsx).

## Stack

| | |
| --- | --- |
| Front-end | Vite 8, React 19, React Router 8, TypeScript 7, Tailwind CSS 4, shadcn/ui (back office), i18next (French only) |
| API | Node 26, Express 5, Mongoose 9, zod 4. Node runs the TypeScript sources directly: no API build step |
| Accounts | Better Auth: email + password sessions, admin plugin, password reset, rate-limited sign-in. No public sign-up |
| Emails | Resend (booking requests, password reset, backup copies). Without a key, emails are printed in the logs |
| Backups | Encrypted (AES-256-GCM) MongoDB dumps on a schedule (croner), downloadable from the back office |
| Database | MongoDB 8, in the same compose stack |
| Tooling | pnpm 12 workspace, Biome (lint + format), Vitest with 100 % coverage (Testing Library on the front-end, supertest and an in-memory MongoDB on the API), GitHub Actions |

## Getting started

Requirements: Node 24 or later (26 LTS recommended), pnpm 12 (`npm install -g pnpm@12`), Docker.

```bash
git clone git@github.com:teovlt/bonheur-du-royans.git
cd bonheur-du-royans
pnpm install
pnpm db     # MongoDB in Docker, on localhost:27017
pnpm --filter server create-admin   # your first back-office account: answer "dev" for the role
pnpm dev    # front-end on http://localhost:5173, API on http://localhost:3000
```

The back office is at <http://localhost:5173/admin>. No `.env` is needed in development: every variable has a
development default, emails (booking requests, password reset links) are printed in the terminal of `pnpm dev`, and
backups are off until you set `BACKUP_ENCRYPTION_KEY`.

In development Vite serves the front-end and forwards `/api`, `/robots.txt` and `/sitemap.xml` to the API. In
production the API serves the built front-end itself, on one port.

## Deploying to a VPS

### With Dokploy

1. **Create → Docker Compose**, point it at the repository, compose path `./compose.yaml`.
2. In **Advanced**, turn on **Isolated Deployment**: the stack gets its own network, which Traefik joins.
3. **Environment**: paste [`.env.example`](.env.example) and fill it in. At least `SITE_URL` (the domain, with
   `https://`), `AUTH_SECRET` and `BACKUP_ENCRYPTION_KEY` (each `openssl rand -hex 32`, two different values), your
   own `ADMIN_EMAIL` / `ADMIN_PASSWORD`, and the [Resend](#booking-requests-and-emails) variables. Save
   `BACKUP_ENCRYPTION_KEY` in your password manager now: see [Backups](#backups).
4. **Domains**: add the domain on service `bonheur-du-royans-app`, port `3000`, HTTPS on.
5. **Deploy**. The app waits for MongoDB to be healthy, creates your dev account, then reports healthy itself.
6. Sign in at `https://<domain>/admin`, change the password, then delete `ADMIN_PASSWORD` from the environment.

### Without Dokploy

```bash
cp .env.example .env   # then fill it in, as in step 3 above
docker compose up -d --build
```

The site answers on `http://127.0.0.1:3000`, from the VPS itself only (see
[`compose.override.yaml`](compose.override.yaml)). Put a reverse proxy with HTTPS in front, for example Caddy:
`example.com { reverse_proxy 127.0.0.1:3000 }`.

### What runs

| Service | Role | Reachable from |
| --- | --- | --- |
| `bonheur-du-royans-app` | API under `/api`, built site for every other path, health check on `/healthz` | the reverse proxy, port 3000 |
| `mongo` | MongoDB 8. Its data lives in the `mongo-data` volume and survives redeploys | the `bonheur-du-royans-app` service only |

Backups are written to the `backups` volume. `docker compose down` keeps both volumes; `docker compose down -v`
**deletes the database and the backups on the server**.

## Back office and roles

Visitors never have an account. Accounts exist only to reach
the back office at `/admin`, and each one has a role ([`shared/roles.ts`](shared/roles.ts)):

| | `admin` (the client) | `dev` (you) |
| --- | --- | --- |
| **Comptes**: list accounts, change their own password | yes | yes |
| Create and remove `admin` accounts | yes | yes |
| Create and remove `dev` accounts | no | yes |
| **Demandes** (`/admin`): answer, confirm, refuse the booking requests | yes | yes |
| **Disponibilités** (`/admin/availability`): block and free dates | yes | yes |
| **Tarifs** (`/admin/tarifs`): seasons, prices, extras, simulator | yes | yes |
| **Infos pratiques** (`/admin/infos`): phone, email, hours, pets | yes | yes |
| **Infos légales** (`/admin/legal`) | no | yes |
| **Sauvegardes** (`/admin/backups`) | no | yes |

The API enforces every line of this table; the back office only hides what an account cannot use (an admin who
types `/admin/backups` gets "page not found", and the API answers 403). Better Auth's other account endpoints
(change a role, set someone else's password, impersonate) are closed, so an admin can never act as a dev.

- **No public sign-up.** Better Auth's sign-up endpoint is turned off on the server, not just hidden.
- **First account**: created at startup from `ADMIN_EMAIL` / `ADMIN_PASSWORD`, with the `dev` role, only while the
  database has no user at all. Once anyone exists it never runs again, so leaving the variables set is harmless,
  but the password should not stay in the environment.
- **Sharing access**: from **Comptes**, an account adds another one (name, email, password, and the role for a dev)
  and sends them the password; they change it from the same page. Nobody can remove their own account.
- **Forgotten password**: **Mot de passe oublié ?** on `/login` emails a link (valid one hour, once) to
  `/reset-password`, where the account chooses a new password; every session of that account is then signed out.
  It needs Resend in production; in development the link is printed in the terminal. The answer is the same whether
  the email has an account or not, and in production each visitor IP can ask 3 times every 15 minutes.
- **From the terminal**: creates an account (it asks for the role), or sets a new password when the email already
  exists, which also signs that account out everywhere. The way back in when no email can be sent:

  ```bash
  docker compose exec bonheur-du-royans-app node src/scripts/create-admin.ts   # production
  pnpm --filter server create-admin                          # development
  ```

- Sign-in only accepts requests from `SITE_URL` and is rate limited per visitor IP (hence `TRUST_PROXY`).
  Passwords need 12 characters or more.
- `/login`, `/forgot-password`, `/reset-password` and `/admin` are sent with `X-Robots-Tag: noindex`, and their code
  is only downloaded when they are opened.

To add a back-office page: create it in `src/pages/Admin/`, add it to `sections` in
[`src/pages/Admin/layout.tsx`](src/pages/Admin/layout.tsx) (`devOnly: true` for a technical page) and to
`src/router/routes.tsx` (inside the `DevOnly` route for a technical page). Protect its API routes with
`requireRole(auth, ["dev"])` or `requireRole(auth, ["admin", "dev"])` from
[`server/src/routes/admin.ts`](server/src/routes/admin.ts).

## Legal pages

French law requires a legal notice on every professional site (LCEN), and the GDPR a privacy policy as soon as
personal data is collected (the booking form does). The site has both:

- `/mentions-legales`: publisher (name, legal form and capital, address, SIRET / RCS, VAT number, email, phone,
  publication director), host (name, address, contact), intellectual property, a link to the privacy policy and the
  site's author;
- `/confidentialite`: data controller, what the booking form collects and why, how long it is kept, the processors
  (host, Resend), cookies (none besides the back office's session), visitors' rights and the CNIL.

The details come from **Infos légales** in the back office (devs only), stored in MongoDB (`settings` collection, so
they are in every backup) and served by `GET /api/legal`. A field left empty shows as "à compléter" on the public
pages, so nothing goes unnoticed. The surrounding text is in `src/locales/fr.json` under `legal`: it is a starting
point to review with the client, not legal advice.

The footer links to both pages and credits the site's author; change `AUTHOR` in
[`src/components/customs/footer.tsx`](src/components/customs/footer.tsx) to credit someone else.

## Pages and 404

The site's URLs are listed once, in [`shared/routes.ts`](shared/routes.ts), which both the React router and the
server read. The server answers any other URL with a **real 404 status** (the React app still shows its "page not
found" screen), so search engines never index a made-up URL. To add a page:

1. add its path to `paths` and `pagePatterns` in `shared/routes.ts` (and to `privatePatterns` to keep it out of
   search engines);
2. create the page in `src/pages/`, and call `usePageMeta(title, description)` in it;
3. give it an element in `src/router/routes.tsx`;
4. link it from `links` in [`src/components/customs/navbar.tsx`](src/components/customs/navbar.tsx) if it belongs in
   the menu.

A path with `:param` matches one segment, a trailing `/*` a whole section.

## SEO

- **`/robots.txt`** lets every crawler in, except on `/api/`, and points to the sitemap.
- **`/sitemap.xml`** lists every public page of `shared/routes.ts` that has no parameter, with `SITE_URL` as the
  domain: a new page is in it without anything else to do. Submit it once in Google Search Console.
- **Titles and descriptions**: each page calls `usePageMeta` ([`src/lib/page-meta.ts`](src/lib/page-meta.ts)), which
  sets the tab title (`Réserver · Le Bonheur du Royans`) and the `<meta name="description">`. Google
  runs the JavaScript and reads them.
- **Link previews** (WhatsApp, LinkedIn, Slack…) do not run JavaScript: they read the `og:` tags of `index.html`,
  which describe the whole site. Add an `og:image` there once the site has a visual.
- Private pages get `X-Robots-Tag: noindex`, unknown pages a real 404.

## Booking requests and emails

`/reserver` sends a **request**, not a booking: nothing is paid. The server checks the dates, the number of guests and
the calendar, works out the price, keeps the request in the `requests` collection, emails it to `CONTACT_EMAIL`
through [Resend](https://resend.com) with the visitor's address as *Reply-To*, and tells the visitor it arrived. It has
a hidden honeypot field against bots and accepts 5 requests per hour per visitor IP. MongoDB deletes a request 3 years
after it was sent, as the privacy policy says. The same mailer sends the password reset links and the backup copies.

In **Demandes** the owners answer, note the price agreed, then **confirm**: the dates are taken in the calendar. The
visitor is not told by the site. **Disponibilités** is for the other dates to block (works, a stay booked by phone).
A large chalet is full once both are taken; a stay in the whole guesthouse takes its rooms, and the other way round
(`fullPeriods` in [`shared/booking.ts`](shared/booking.ts)).

## Prices

**Tarifs** holds the seasons (day and month, the same every year, no overlap) and, for each accommodation, a price per
night, week-end and week in each season. `quoteStay` in [`shared/pricing.ts`](shared/pricing.ts) works out a stay for the
booking page, the simulator and the server: whole weeks from the arrival, then a week-end (two nights from a Friday) or
nights, else a share of the week. Extras are listed on `/tarifs` but not added to the total.

**Without `RESEND_API_KEY`, nothing is sent**: every email is printed in the app's logs (`docker compose logs bonheur-du-royans-app`,
or the terminal of `pnpm dev`), which is enough in development.

### Setting up Resend

1. Create an account on [resend.com](https://resend.com). The free plan is plenty for a showcase site.
2. **Domains → Add Domain**: enter the site's domain, or better a subdomain such as `mail.example.com` so the
   client's own mailbox settings are untouched. Resend shows DNS records: an MX and a TXT record for SPF on
   `send.<domain>`, a TXT record for DKIM on `resend._domainkey.<domain>`. Add them at the domain's registrar
   (OVH, Gandi, Cloudflare…), then click **Verify**. It usually takes a few minutes, up to a few hours.
3. Optional but recommended: a DMARC record, `_dmarc.<domain>` TXT `v=DMARC1; p=none;`.
4. **API Keys → Create API Key**, permission **Sending access**, restricted to that domain. Copy it into
   `RESEND_API_KEY` (it is shown only once).
5. Set `MAIL_FROM` to an address on the verified domain, for example `Le Bonheur du Royans <contact@mail.example.com>`,
   and `CONTACT_EMAIL` to the client's inbox. Redeploy.

Before the domain is verified you can test with `MAIL_FROM=Test <onboarding@resend.dev>`: Resend then delivers only
to the address of your own Resend account, so set `CONTACT_EMAIL` to it.

If a message does not arrive, the app logs the Resend error, and the Resend dashboard (**Emails**) shows each
send with its status.

To send other emails from the API, use the `mailer` that [`server/src/server.ts`](server/src/server.ts) creates
(`mailer.send({ to, subject, text, html })`).

## Backups

The app backs up the whole database on its own and encrypts each file with `BACKUP_ENCRYPTION_KEY`
(AES-256-GCM): a backup that leaks, by email or from a stolen disk, cannot be read without the key.

- **When**: every night at 3:00, Paris time (`BACKUP_CRON`, `BACKUP_TIMEZONE`; `BACKUP_CRON=off` disables it), and
  whenever a dev clicks **Sauvegarder maintenant** in `/admin/backups`.
- **Where**: the `backups` volume, as `<site-name>-<date>.jxbk`. The `BACKUP_RETENTION` most recent ones are kept (14).
- **Off the server**: set `BACKUP_EMAIL` and each backup is also emailed there through Resend (files over 25 MB stay
  on the server only). Devs can also download any backup from `/admin/backups`. A backup that only exists on the
  server does not survive the server.

### The key

```bash
openssl rand -hex 32
```

Generate it once per site and **save it outside the server** (password manager), next to the site's name.
Without it no backup can ever be read, and nobody can recover it. Do not change it: older backups still need the
old one.

### Restoring

The restore script runs in the app container, which already has the key. A file name is looked up in the backup
volume; to restore a downloaded or emailed file, copy it into the container first.

```bash
docker compose cp ./demo-site-2026-12-08T03-00-00Z.jxbk bonheur-du-royans-app:/backups/           # only for a file from elsewhere
docker compose exec bonheur-du-royans-app node src/scripts/restore-backup.ts <file> --check       # decrypt and list, change nothing
docker compose exec bonheur-du-royans-app node src/scripts/restore-backup.ts <file>               # into an empty database
docker compose exec bonheur-du-royans-app node src/scripts/restore-backup.ts <file> --replace     # overwrite the current data
docker compose restart bonheur-du-royans-app
```

Without `--replace` the script refuses to touch a collection that already holds documents. With it, it asks you to
type the database name before deleting the current documents of the collections in the backup. On a new server:
deploy, then restore, then restart.

## Environment variables

Every variable is described in [`.env.example`](.env.example), which is the file to copy. In development every
variable is optional. In production (the Docker image), `SITE_URL`, `AUTH_SECRET` and `BACKUP_ENCRYPTION_KEY` are
required: the app refuses to start without them and says which one is missing. An empty line such as `AUTH_SECRET=`
counts as unset.

| Variable | Default | Purpose |
| --- | --- | --- |
| `SITE_URL` | `http://localhost:5173` in development | Public URL of the site: sign-in origin, links in emails, sitemap |
| `AUTH_SECRET` | a development-only value | Signs the session cookies. One per site: `openssl rand -hex 32` |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME` | none, none, `Dev` | First account (role `dev`), created while the database has no user |
| `SITE_NAME` | `Le Bonheur du Royans` | Shown in email subjects and backup file names |
| `RESEND_API_KEY` | none | Resend API key. Without it emails are printed in the logs |
| `MAIL_FROM` | `Le Bonheur du Royans <onboarding@resend.dev>` | Sender, on a domain verified in Resend |
| `CONTACT_EMAIL` | none | Receives the booking requests |
| `BACKUP_ENCRYPTION_KEY` | none (backups off in development) | 64 hex characters, `openssl rand -hex 32`. Keep a copy off the server |
| `BACKUP_EMAIL` | none | Also email each backup there |
| `BACKUP_CRON`, `BACKUP_TIMEZONE` | `0 3 * * *`, `Europe/Paris` | When the automatic backup runs. `off` disables it |
| `BACKUP_RETENTION` | `14` | Backups kept on the server |
| `BACKUP_DIR` | `/backups` in Docker, `./backups` in development | Where backups are written |
| `PORT` | `3000` | Port the app listens on in its container |
| `MONGODB_URI` | the stack's `mongo` service (`mongodb://localhost:27017/bonheur-du-royans` in development) | Set it only to use an external database |
| `TRUST_PROXY` | `1` in Docker, `0` in development | Number of reverse proxies in front of the app, so `req.ip` is the visitor's |
| `APP_PORT`, `MONGO_PORT` | `3000`, `27017` | Host ports of a plain `docker compose up` (local only) |

## Tests

```bash
pnpm test
```

runs the front-end tests, then the API tests, each with a coverage report, and **fails below 100 %** of lines,
branches, functions and statements. CI runs it on every push, so the site stays fully covered: write the tests
of a new feature with it.

- **Front-end** (`src/**/*.test.tsx`, Vitest + jsdom + Testing Library): pages are rendered with `renderPage`
  ([`src/test/render.tsx`](src/test/render.tsx)) and driven like a visitor would. `src/test/` also has stand-ins for
  the auth client (`vi.mock("@/lib/auth-client", () => import("@/test/auth-client"))`, `setSession("dev")`), for the
  API (`mockApi({ "GET /api/legal": json(200, …) })`) and for toasts.
- **API** (`server/tests/`, Vitest + supertest): each file starts its own in-memory MongoDB (`useTestDatabase`), so
  accounts, backups and restores run against a real database. The first run downloads the MongoDB binary.
- **Not measured**, because they only wire tested code together: shadcn's generated components
  (`src/components/ui/`), `src/main.tsx`, `server/src/index.ts` and `server/src/scripts/` (their logic is in
  `server/src/server.ts` and `server/src/cli/`, which are).

`pnpm vitest` (front-end) and `pnpm --filter server exec vitest` (API) run the tests in watch mode.

## Scripts

| Command | What it does |
| --- | --- |
| `pnpm dev` | Front-end and API with hot reload |
| `pnpm db` | Start MongoDB alone in Docker |
| `pnpm build` | Type-check and build the front-end to `dist/` |
| `pnpm typecheck` | Type-check the front-end and the API |
| `pnpm test` | Every test, with 100 % coverage required |
| `pnpm --filter server create-admin` | Create an account (dev or admin), or reset an account's password |
| `pnpm --filter server restore-backup <file> [--check \| --replace]` | Restore a backup into the development database |
| `pnpm lint` / `pnpm format` | Biome check / fix |

[GitHub Actions](.github/workflows/ci.yml) runs lint, typecheck, tests and build on every push to `main` and every
pull request, and checks that the Docker image builds.

## Project structure

```
src/                    front-end
 ├─ components/ui/      shadcn components (pnpm dlx shadcn add <name>)
 ├─ components/customs/ navbar and footer
 ├─ components/site/    the blocks the pages are made of
 ├─ assets/             logo, pictograms, photos
 ├─ locales/            fr.json: back office, sign-in and legal texts (the pages hold their own)
 ├─ lib/                auth client, api() fetch helper, usePageMeta, i18n
 ├─ pages/              one folder per page, tests next to them
 │   ├─ Admin/          the back office (layout, Users, Availability, Legal, Backups, the DevOnly guard)
 │   └─ Legal/          legal notice and privacy policy
 ├─ router/routes.tsx   the element of each page
 ├─ styles/index.css    every color, radius and font of the site
 └─ test/               test setup, renderPage() and stand-ins
shared/                 read by the front-end and the API
 ├─ routes.ts           the site's URLs, private pages, sitemap pages
 ├─ roles.ts            admin and dev, and what each can do
 ├─ legal.ts            the legal information fields
 ├─ booking.ts          accommodations, form limits, dates, calendar
 ├─ pricing.ts          seasons, prices, price of a stay
 └─ site-info.ts        practical details
server/
 ├─ src/server.ts       starts everything from the environment (src/index.ts calls it)
 ├─ src/app.ts          Express app: API, robots.txt, sitemap.xml, built site
 ├─ src/auth/           Better Auth setup, roles guard, password reset email, first-account seed
 ├─ src/availability/   nights already taken
 ├─ src/backups/        encryption, export / restore, schedule
 ├─ src/cli/            logic of the terminal scripts (src/scripts/ only runs it)
 ├─ src/email/          Resend mailer (logs when there is no key)
 ├─ src/legal/          legal information storage
 ├─ src/requests/       booking requests
 ├─ src/site/           prices and practical details
 ├─ src/routes/         /api/booking, /api/availability, /api/legal, /api/admin, SEO files
 ├─ src/config/env.ts   every environment variable, validated at startup
 └─ tests/
Dockerfile              one image: API + built front-end
compose.yaml            app + MongoDB
.github/workflows/      CI
```

## License

The code is under the MIT license. The logo, photos and texts of Le Bonheur du Royans are not: they belong to their
owners.
