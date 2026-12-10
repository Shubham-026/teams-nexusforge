# Design System — NexusForge Workspace

<!-- impeccable:design-schema 1 -->

## Direction

- **Mode:** `Operate` (authenticated internal team workbench)
- **Theme Mode:** Dual parity (`light+dark`) — **Warm Alabaster + Muted Pastels** (light) and **Obsidian Charcoal** (dark)
- **Posture:** Restrained, architectural, borderless hairline hierarchy — flat lists, hairline tables, zero nested cards, right-side slide-over drawers replacing heavy centered modals.

## Color & Surface Architecture

Declared centrally in `app/tokens.css` (OKLCH/hex paired semantic variables) and consumed via Tailwind CSS utilities in `tailwind.config.ts` and `app/globals.css`:

- **Light Mode (Warm Alabaster Pastel):**
  - Canvas (`--color-canvas`): `#FAF8F5` (warm alabaster studio paper)
  - Tinted Well (`--color-surface`): `#F3EFE9`
  - Raised / Drawer (`--color-elevated`): `#FFFFFF`
  - Hairlines (`--color-rule`, `--color-rule-strong`): `#E6E0D6`, `#D4CCC0`
  - Ink (`--color-ink`, `--color-ink-2`, `--color-ink-muted`): `#17161B`, `#4B4854`, `#6B6875`
  - Pastel Accents (signals & semantic washes, contrast >= 4.5:1): Lilac (`#624CC2` / `#EFEBFB`), Sage Mint (`#1C6E56` / `#E5F3ED`), Sky (`#255D99` / `#E7F0FA`), Peach (`#A64E30` / `#FAEDE7`), Rose (`#B8304F` / `#FCEBF0`), Amber (`#945608` / `#FBF2DF`).
- **Dark Mode (Obsidian Charcoal):**
  - Canvas (`--color-canvas`): `#0E1014` (never pure `#000`)
  - Tinted Well (`--color-surface`): `#15181F`
  - Raised / Drawer (`--color-elevated`): `#1B1F28`
  - Hairlines (`--color-rule`, `--color-rule-strong`): `#252A36`, `#353C4D`
  - Ink (`--color-ink`, `--color-ink-2`, `--color-ink-muted`): `#F2F1EE`, `#B2B5C0`, `#8A8E9C` (never pure `#fff`)
  - No drop shadows or chromatic glow in dark mode; elevation via lightness steps (+3% L) and 1px hairlines.

## Typography

- **Primary UI & Display:** `Plus Jakarta Sans` (`--font-sans`), fixed `rem` scale, body >= 14px (16px on forms mobile / prose), sentence-case labels without tracked uppercase noise.
- **Technical & Tabular Data:** `JetBrains Mono` (`--font-mono`) strictly for UIDs, phone numbers, URLs, code snippets, and `tabular-nums` alignment on numeric metrics.

## Shell & Layout Mechanics

- **Top Workspace Navigation:** Single sticky `56px` horizontal header (`TopNavShell`) containing `/logo.jpeg`, 5 consolidated RBAC hubs (`Overview`, `Tasks`, `Growth`, `Content`, `Settings`), theme switcher, user link, and sign-out action. No permanent left sidebar clutter.
- **Architectural Content Containers:** `max-w-6xl` centered measure (`overflow-x: clip`), segmented tabular stat strips parted by `1px` vertical hairlines, horizontal hairline tables, and slide-over **Right Drawers** (`nf-drawer`) for creation/editing workflows.
- **Accessibility & Motion:** Instant `2px` `:focus-visible` outlines using `--color-focus`, `150ms–200ms` state-only transitions (`transition-colors`, `transition-transform`, `transition-opacity`, zero `transition-all`), full `prefers-reduced-motion: reduce` fallback, `44px` minimum hit targets on touch.
