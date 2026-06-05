# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

- `npm run dev` — start Next.js dev server on http://localhost:3000
- `npm run build` — production build
- `npm run start` — serve the production build
- `npm run lint` — ESLint (`next/core-web-vitals` + `next/typescript`)

There is no test runner configured.

## Architecture

Next.js 14 App Router + TypeScript. All current pages use `"use client"` — there is no server-side data fetching yet. The Supabase SDK is installed but unused; `.env.local` contains placeholder URL/keys.

### Layout shell

Every page renders through `src/components/layout/AppShell.tsx`, a fixed three-column layout:

```
Sidebar (240px)  |  Main (TopBar + children)  |  ChatPanel (320px, optional)
```

Widths come from CSS variables in `src/app/globals.css` (`--sidebar-width`, `--chat-panel-width`, `--topbar-height`). Pages opt in to the right-hand `ChatPanel` and the `TopBar` via `AppShell` props (`showChatPanel`, `showTopBar`, plus forwarded `tripName` / view-toggle props). `ChatPanel` has two modes — `"chat"` (default, interactive thread) and `"proactive"` (single suggestion card used on the trip setup screen).

### Pages

- `src/app/page.tsx` — Trip setup form. Holds all form state locally; submit currently just `console.log`s and `alert`s. The destination autocomplete is purely client-side against the hard-coded `SUGGESTED_DESTINATIONS` array.
- `src/app/trip/page.tsx` — Daily itinerary. List/map view is driven by a `?view=` URL search param via `useSearchParams` / `router.push`, so the page is wrapped in a `<Suspense>` boundary (Next.js requirement when reading search params in a client component). Trip days are generated dynamically from a hard-coded start/end date (`generateTripDays("2026-10-12", "2026-10-18")`) by cycling through the 7 `DAILY_TEMPLATES` blocks defined at the top of the file. There is no persistence — editing or rearranging activities does not survive a reload.

### Map

`src/components/map/MapComponent.tsx` uses `react-leaflet`. It must be imported via `next/dynamic` with `ssr: false` (see the trip page) — Leaflet touches `window` at module load, which breaks SSR. The component:

- Patches `L.Icon.Default.prototype._getIconUrl` to fix the well-known broken-marker bug under Webpack.
- Renders numbered custom `L.divIcon` markers (terracotta when highlighted, white otherwise) with inline-styled HTML — the icon HTML uses Tailwind classes *and* duplicate inline `style` because Leaflet injects markers outside React's component tree, where Tailwind utilities are not always reliably applied at first paint.
- Uses a nested `ChangeView` child that calls `useMap().fitBounds(...)` with asymmetric padding (300px top-left) so markers aren't hidden behind the floating itinerary overlay card.

### Design system

The styling is opinionated and centralized; prefer the existing tokens over ad-hoc values.

- **Tailwind theme** (`tailwind.config.ts`): `brand.*` is a terracotta/sienna ramp (`500` = `#8B5E3C`), `warm.*` is the neutral gray ramp, `surface.{DEFAULT,raised,page,muted}` covers backgrounds. Custom font sizes: `2xs` / `3xs`. Custom letter-spacing: `tracking-editorial` (0.12em, used on uppercase eyebrow labels).
- **Fonts**: Playfair Display (`font-serif`) for headings and italic editorial accents; Inter (`font-sans`) for body. Loaded via `next/font/google` in `src/app/layout.tsx` and exposed as `--font-playfair` / `--font-inter`.
- **Component classes** in `src/app/globals.css` (`@layer components`): `.card`, `.pill`, `.nav-item` / `.nav-item--active`, `.chat-bubble`, `.chat-action` / `.chat-action--primary` / `.chat-action--secondary`, `.chat-tip`, `.section-label`. Reuse these instead of recreating equivalent utility stacks.
- **Animations**: `animate-fade-in`, `animate-slide-in-right`, `animate-slide-in-left` are defined in the Tailwind config.

### Path alias

`@/*` → `src/*` (configured in `tsconfig.json`). Use it for all internal imports.
