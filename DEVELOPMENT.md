# Development

Everything you need to run, build, and extend favorcare.org locally.

## Prerequisites

- **Node ≥ 22.12** (24 recommended) — `brew install node@24`.
- **pnpm** — `corepack enable pnpm`; the exact version is pinned by
  `packageManager` in `package.json`.

## Getting started

```sh
pnpm setup  # deps + git hygiene (commit template, commit-msg hook)
pnpm dev    # start the dev server
```

Open the URL printed in the terminal (typically <http://localhost:5173>).

## Common tasks

| Task                   | Command                          |
| ---------------------- | -------------------------------- |
| One-time setup         | `pnpm setup`                     |
| Develop                | `pnpm dev`                       |
| Format / lint / types  | `pnpm check`                     |
| Unit tests             | `pnpm test`                      |
| Format code            | `pnpm exec prettier --write .`   |
| Lint                   | `pnpm exec oxlint`               |
| Production build       | `pnpm build`                     |
| Serve production build | `pnpm preview` (runs in workerd) |

`pnpm check` runs `prettier --check . && oxlint && tsc --noEmit` — run it, plus
`pnpm test` and `pnpm build`, before considering any work done.

## Architecture

This is a [**vinext**](https://github.com/cloudflare/vinext) app — the Next.js
App Router API reimplemented on Vite, with React 19 and Tailwind CSS v4, running
on Cloudflare Workers.

- **File-system routing** — `app/` holds the routes. `app/layout.tsx` is the
  root layout (`<html>`, fonts, skip link, analytics); `app/(site)/layout.tsx`
  adds the accreditation popup for favorcare.org pages, while
  `app/coffeeforacause/` (the campaign sub-brand) sits outside that group with
  its own layout. `app/(site)/page.tsx` is the home page.
- **Metadata** — each page exports `metadata` (or `generateMetadata`) instead of
  a `<Head>` block, built with `pageMetadata()` (`components/seo.ts`) so it
  carries the canonical link and share tags. `app/sitemap.ts` and
  `app/robots.ts` serve `/sitemap.xml` and `/robots.txt`; add a new page to the
  sitemap's list. Old WordPress addresses redirect in `proxy.ts` (map in
  `utils/redirects.ts`), the other redirects live in `next.config.ts`; unknown
  URLs render `app/not-found.tsx`.
- **Server Components by default** — everything renders on the server with zero
  client JS. A file that starts with `"use client"` is hydrated: all of those
  live in `islands/`.
- **Server Actions** — forms that need a backend step (`/signup`, contact,
  newsletter) use a `"use server"` action behind a client island
  (`useActionState`), and degrade to a plain POST without JS.
- **Env** — public config is build-time `NEXT_PUBLIC_*` (see Analytics below).

## Styling (Tailwind v4)

Tailwind v4 is configured entirely in CSS — **there is no
`tailwind.config.js`**.

- The Vite plugin is registered in [`vite.config.ts`](vite.config.ts)
  (`@tailwindcss/vite`).
- Design tokens live in the `@theme` block of
  [`app/globals.css`](app/globals.css), transcribed from
  [**DESIGN.md**](DESIGN.md). They generate utilities like `bg-primary`,
  `text-on-surface`, and `rounded-full`.
- **Inter** is loaded via a Google Fonts `<link>` in `app/layout.tsx`.
- **Sub-brands** (Coffee for a Cause) get their own components
  (`components/campaigns/<slug>/`) and a scoped variable override
  (`app/<slug>/theme.css`, e.g. `.cfac`) applied by their nested layout — see
  DESIGN.md, "Sub-brand themes". Never hardcode sub-brand hexes in components.

To change a color or radius, update the token in **DESIGN.md** first, then
mirror it in `app/globals.css`.

### Adding a page

Create `app/(site)/<slug>/page.tsx`, e.g. `app/(site)/what-we-do/page.tsx`:

```tsx
import type { Metadata } from "next";
import { Header } from "../../../components/Header.tsx";
import { Footer } from "../../../components/Footer.tsx";

export const metadata: Metadata = {
  title: "What We Do — Favor Care",
};

export default function WhatWeDoPage() {
  return (
    <>
      <Header />
      <main id="main-content" tabIndex={-1}>
        {/* … */}
      </main>
      <Footer />
    </>
  );
}
```

A page file exports only `default`, `metadata`/`generateMetadata` and
`generateStaticParams` — helpers belong in `components/` or `utils/`.

### Adding a component / island

- **First read [COMPONENTS.md](COMPONENTS.md)** — the component catalog and the
  page-building rules. Reuse before you build.
- **Server component** → `components/Foo.tsx` (imported by pages; no client JS).
  The class prop is `className`.
- **Interactive component (island)** → `islands/Foo.tsx`, first line
  `"use client"`; use React hooks for state. Props must be serializable (plus
  server-rendered `children`).
- New components get a `/storybook` specimen and a COMPONENTS.md entry in the
  same change.

## Testing

`pnpm test` runs `vitest run`. Tests live next to the code as `*_test.ts` (see
[`components/signup_test.ts`](components/signup_test.ts)).

- **Pure logic gets tests** — action/handler helpers, validation, islands math,
  content helpers. New or changed logic ships with passing tests in the same
  change.
- **Server-rendered markup doesn't** — that's covered by `pnpm check` and a
  visual pass on `/storybook`.

## Copy & content

User-facing copy follows [**BRAND.md**](BRAND.md) — raw, authentic, hopeful;
reality → hope → ask; never invent people, quotes, or stats. Canonical strings
live in [`components/content.ts`](components/content.ts) and
[`components/posts.ts`](components/posts.ts).

## Assets (images)

`public/images/` is tracked in git and served in production from Cloudflare R2
(see [MIGRATION.md](MIGRATION.md), Phase 2):

- **Local dev** images resolve from `public/images/` as-is — the tracked files
  ship with the clone, no rclone or R2 setup needed.
- **Adding images**: drop them in `public/images/` and commit. Merging to main
  triggers the sync-assets workflow, which publishes the tree to R2
  (`.github/workflows/sync-assets.yml`). The local `pnpm assets:push` remains
  for manual/hotfix publishes (requires [rclone](https://rclone.io/) and the
  `favorcare-media` remote — one-time setup documented in `scripts/assets.ts`).
- In markup, always reference images through `asset()` from
  [`utils/assets.ts`](utils/assets.ts) — it returns the local path in dev and
  prefixes `NEXT_PUBLIC_ASSET_BASE_URL` (the R2 custom domain) in production.
  Root-level files (`/logo-*.svg`, favicon) are not part of this scheme: the
  bucket does not hold them, so `asset()` returns them unchanged and the Worker
  serves them.

## Analytics & UTM tracking

Three free vendors, all key-driven and independently optional — an unset key
means that vendor's snippet never renders, and `components/Analytics.tsx`
returns null (no island, no scripts) when all three are unset:

| Key                                      | Vendor                   | Where to get it                                             |
| ---------------------------------------- | ------------------------ | ----------------------------------------------------------- |
| `NEXT_PUBLIC_GA4_MEASUREMENT_ID`         | Google Analytics 4       | GA Admin → Data streams → Web → Measurement ID (`G-…`)      |
| `NEXT_PUBLIC_MIXPANEL_TOKEN`             | Mixpanel                 | Project → Settings → Project Settings → Project Token       |
| `NEXT_PUBLIC_CLOUDFLARE_ANALYTICS_TOKEN` | Cloudflare Web Analytics | dash.cloudflare.com → Web Analytics → your site → the token |

The keys are public identifiers, not secrets. Where they live:

- **Local dev** — copy `.env.example` to `.env.local` and fill in what you have,
  then restart `pnpm dev`.
- **Production (Workers)** — fill the values in the committed `.env.production`.
  They are inlined at **build** time by
  [`utils/analytics.ts`](utils/analytics.ts), so a change needs a rebuild and
  redeploy — the same pattern as `NEXT_PUBLIC_ASSET_BASE_URL`.

### UTM attribution

A landing whose URL carries `utm_*` params writes two touches to localStorage
(pure logic in [`utils/utm.ts`](utils/utm.ts), tested): `fc_utm_first` once per
browser, `fc_utm_last` refreshed on every campaign landing. Every custom event
carries both as `first_utm_*` / `last_utm_*` props, so conversions report the
campaign that produced them even when they happen on a page the campaign didn't
land on. In GA4, register those keys as custom dimensions to break reports down
by them; Mixpanel shows event properties out of the box.

### Events

| Event                 | Fires when                                                            | Source                    |
| --------------------- | --------------------------------------------------------------------- | ------------------------- |
| page_view             | every page (automatic in all three vendors)                           | snippets                  |
| `donate_click`        | header DONATE pill (`location: "header"`)                             | `Button track` prop       |
| `cta_band_click`      | black closing-band CTA (`CtaBand`)                                    | `Button track` prop       |
| `give_hero_click`     | give-now hero GIVE NOW                                                | `Button track` prop       |
| `give_online_click`   | give-now portal buttons (`region`: ph / us / au)                      | `Button track` prop       |
| `contact_submit`      | ContactForm submits (home card + contact page)                        | `DeliveryForm trackEvent` |
| `newsletter_submit`   | NewsletterForm submits                                                | `DeliveryForm trackEvent` |
| `tax_proof_submit`    | TaxDeductibleForm submits                                             | `MailtoForm trackEvent`   |
| `volunteer_submit`    | /signup submit click (best effort — the form POSTs to the server)     | `Button track` prop       |
| `cfac_donate_success` | /coffeeforacause/thanks mount (post-donation landing; `fund: "cfac"`) | `TrackView` island        |

To instrument anything else: `<Button track="name">`, any element with
`data-track="name"` (plus optional `data-track-props` JSON), or
`track("name", { … })` from an island / `favorcareTrack(…)` in the console — all
three fan out to every configured vendor with UTM attribution merged in.

### Verifying

Set the keys in `.env.local`, `pnpm dev`, then: GA4 → Admin → DebugView,
Mixpanel → Live view, Cloudflare → Web Analytics. Click a tracked CTA or run
`favorcareTrack("demo")` in the console. With no keys set, view-source shows no
analytics markup at all.

**Privacy** — the privacy policy already discloses Google Analytics; keep PII
out of event props (MIGRATION.md rule: no donor PII in analytics).

### Search Console & Bing Webmaster Tools — operator runbook

Free, no code, and the demand-side complement to GA4: the queries people
actually type to find favorcare.org, per-page impressions/clicks, and indexing
status. GA4 sees what visitors did; Search Console sees how they got here.
Verification is DNS-only — the human runs every step below (it is all dashboard
work; nothing touches a server):

1. **Google Search Console** — <https://search.google.com/search-console> →
   **Add property** → choose **Domain** (not URL-prefix) → enter
   `favorcare.org`.
2. Google shows a TXT record — copy the full `google-site-verification=…`
   string.
3. **Cloudflare dashboard** — favorcare.org → **DNS → Records → Add record**:
   Type `TXT`, Name `@`, Content the copied string, TTL auto.
4. Back in Search Console → **Verify** (Cloudflare propagates in minutes).
5. Submit the sitemap: Search Console → **Sitemaps** →
   `https://favorcare.org/sitemap.xml`. **Gap:** no `sitemap.xml` / `robots.txt`
   exists yet (deliberate follow-up) — until one lands, use the **URL
   Inspection** tool to request indexing for key pages by hand.
6. **Bing Webmaster Tools** — <https://www.bing.com/webmasters> → **Import from
   Google Search Console** — one click reuses the same verification.

Gotchas:

- **Domain property over URL-prefix** — URL-prefix verifies one exact scheme +
  host and wants an HTML file at a precise path (i.e. a route); the DNS TXT
  covers `https`, `http`, and every subdomain at once.
- **Keep the TXT record** — re-verification later (domain moves, team changes)
  may need it again.
- `/storybook` already sends `noindex, nofollow` and Search Console respects it
  — keep it out of any future sitemap.
- Google re-crawls on its own schedule (days, not minutes); "Request indexing"
  only nudges a single URL.

## Deployment

Production runs on **Cloudflare Workers** and deploys automatically on every
push to `main` — a merge to `main` is a deploy. The full flow (previews,
secrets, manual deploys, rollback) is in [**DEPLOYMENT.md**](DEPLOYMENT.md).

## AI agents

- **Skills** — `.agents/skills/` (the cross-harness home; `.claude/skills/`
  holds per-skill symlinks for Claude Code) ships repo-level skills:
  `plan-change`, `new-component`, `new-page`, `new-post` (anatomy and how to add
  one in [Repo skills](#repo-skills) below).
- **Docs lookup** — `.mcp.json` provides the project-scope `context7` MCP server
  (live vinext/Next.js/React/Tailwind docs). Claude Code picks it up
  automatically; recent OpenCode versions read the same file, otherwise add the
  same server under the `mcp` key of `opencode.json`.
- **Commit hygiene** — `pnpm setup` wires the `.gitmessage` template and the
  `.githooks/commit-msg` hook (conventional subjects, no AI attribution
  trailers). Both are local to each clone.
- **CI** — every PR runs `pnpm check`, `pnpm test` and `pnpm build`
  (`.github/workflows/check.yml`); deploys are described in
  [DEPLOYMENT.md](DEPLOYMENT.md).

### Repo skills

Each skill is a `SKILL.md` under `.agents/skills/<name>/` with `name` +
`description` frontmatter. That directory is the cross-harness home: OpenCode
and ZCode read `.agents/skills/` natively; Claude Code requires
`.claude/skills/`, so each skill also gets a symlink there (Claude Code's
documented pattern — a `<skill-name>` entry in `.claude/skills/` may be a
symlink to a directory elsewhere). `.opencode/skill` symlinks the whole tree for
older OpenCode versions. On Windows without symlink support, ZCode and OpenCode
still see `.agents/skills/` — only Claude Code loses the pointers.

The `description` is the trigger: harnesses match it against the task at hand.
Phrase it as "do X — use when Y" and keep it in sync with the body under it.

To add one:

1. Create `.agents/skills/<name>/SKILL.md` (kebab-case name, frontmatter first).
2. `ln -s ../../.agents/skills/<name> .claude/skills/<name>` so Claude Code
   discovers it too.
3. Mention the new skill in [AGENTS.md](AGENTS.md) (intro and "Where things
   live") and in the Skills bullet above.

## Current state & roadmap

All five primary-nav pages plus utility pages exist (this replaces the earlier
"homepage only" status):

| Route              | Page                                                                                           |
| ------------------ | ---------------------------------------------------------------------------------------------- |
| `/`                | Homepage                                                                                       |
| `/who-we-are`      | Who we are (mission, vision, team, finances)                                                   |
| `/what-we-do`      | What we do (6 programs)                                                                        |
| `/news-updates`    | Stories & impact (post listing; `/posts` 308s here)                                            |
| `/get-involved`    | Get involved (volunteer, newsletter, give)                                                     |
| `/givenow`         | Donate hub (PH/US/AU giving methods)                                                           |
| `/coffeeforacause` | Coffee for a Cause campaign (+ `/coffeeforacause/thanks` post-donation page) — sub-brand theme |
| `/contact`         | Contact us (form, FAQ, newsletter)                                                             |
| `/posts/<slug>`    | Individual news posts                                                                          |
| `/storybook`       | Component library                                                                              |

The broader program — migrating favorcare.org off WordPress/Elementor onto this
stack as a visual clone, with a native donation checkout, R2 media, and a
Cloudflare Workers cutover — is planned phase-by-phase in
[**MIGRATION.md**](MIGRATION.md). The IA reference remains
[ideas/proposed.svg](ideas/proposed.svg).

**Known gaps that gate production cutover** (see the migration plan):

- **Contact and newsletter delivery need keys** — until the Resend and Mailchimp
  settings are on the Worker, both forms show the office address instead (see
  [DEPLOYMENT.md](DEPLOYMENT.md#secrets)).
- Careers, Press / Media Kit, Terms & Conditions, Accessibility Statement, and
  Donation Policy pages are in the IA but not written yet, so nothing links to
  them. Add each to `components/navigation.ts` with its route.
- ~~A `privacy-policy` route still needs to be built~~ shipped in PR #32
  (`app/(site)/privacy-policy/page.tsx`).
