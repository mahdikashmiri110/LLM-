# Design system: "Alatau"

Applied in `src/app/globals.css` (tokens in the Tailwind v4 `@theme` block, components in `@layer components`) and `src/components/brand.tsx`. This file explains the choices; the CSS is the source of truth for values.

## The idea
KazNU sits in Almaty under the Alatau range, and its logo is built around mountains. Choosing a major is choosing a route, so the one signature element is **a mountain-ridge line**: it draws itself once on the landing page, sits as a small mark in every header, and appears in the sign-in panel. Everything else is quiet and disciplined, so that line stays memorable.

## Color
Cool, snow-and-stone neutrals with a lapis primary. Gold (saffron) is a rare accent, not a theme: blue-and-gold everywhere reads as kitsch.

| Token | Hex | Use |
|---|---|---|
| `snow` | `#F4F7FA` | Page background |
| `surface` | `#FFFFFF` | Panels, inputs, header |
| `line` / `line-strong` | `#DFE5EE` / `#C5CFDC` | Borders |
| `ink` | `#15223B` | Text (deep navy, not black) |
| `ink-soft` | `#3E4B66` | Secondary text, about 8:1 on white |
| `muted` | `#647089` | Tertiary text, about 4.6:1 on white (still AA) |
| `lapis` / `lapis-deep` / `lapis-tint` | `#2B59C3` / `#1F4499` / `#E8EEFB` | Primary actions, links, active states |
| `sky` / `sky-ink` / `sky-tint` | `#1E9DBB` / `#136A80` / `#E3F4F8` | Informational: AI help, demo data |
| `saffron` / `saffron-ink` / `saffron-tint` | `#E0A32E` / `#7A5208` / `#FBF0D8` | The snow-cap on the ridge; "check requirements"; the guidance disclaimer |
| `pine` / `pine-tint` | `#1D7F5A` / `#E2F3EB` | Eligible, success |
| `clay` / `clay-tint` | `#B93A48` / `#FBE8EA` | Ineligible, errors, destructive actions |

Rules: `sky` and `saffron` are fill colors only; use their `-ink` variants for text. Roles (admin, teacher, student) are not color-coded; they differ by navigation. Light theme only, `color-scheme: light`.

## Type
- **Unbounded** (`font-display`) for page headings, the brand word, large numbers and step numbers. It's wide, geometric and drawn for Cyrillic, so Kazakh and Russian headings look intended rather than substituted.
- **Onest** (`font-sans`) for everything else. A calm grotesk with full Kazakh letter support (ә ғ қ ң ө ұ ү һ і) via the `cyrillic-ext` subset.
- Scale: major third (1.25). `h1` is fluid, 1.6–2rem. Body 1rem / 1.55. Line length under 80 characters (`max-w-[52ch]` and similar).
- No all-caps labels, no eyebrow labels, no single highlighted word in headings.

## Shape and depth
Radius encodes hierarchy: `--radius-control` 6px for buttons and inputs, `--radius-panel` 14px for panels, and fully rounded only for status pills. Shadows are almost absent; the single exception is the "best match" card in the recommender, which gets a soft lapis-tinted shadow because it is the one thing the page is about.

## Components (`globals.css`)
`.btn` (+ `-primary`, `-secondary`, `-danger`, `-sm`, `-quiet`), `.field` + `.input` (+ `-sm`), `.panel`, `.alert` (+ `-error`, `-success`, `-info`, `-note`), `.pill` (+ `-neutral`, `-good`, `-check`, `-bad`, `-info`), `.link`, `.table`.

Shared React pieces: `AppShell` (header with brand, section tabs, sign-out), `NavLinks` (active tab indicator), `AuthFrame` (split sign-in/sign-up layout), `BackLink`, `Brand` / `RidgeMark` / `RidgeLine`.

## Motion
One automatic moment: the ridge line draws itself on the landing page (`.ridge-draw`, 2.4s, then the fill and the saffron snow-cap fade in). Everything else answers an action:
- Section tabs: the lapis underline scales in from the centre when you switch.
- Buttons press down slightly (`scale(0.97)`) while active.
- Recommender: the language highlight slides between the three options; results rise in one after another (`.rise-in` with a `--i` stagger) after each answer; "What we checked" and the sources expand smoothly (`details::details-content` transition where supported).
- `prefers-reduced-motion: reduce` collapses every animation and transition to 1ms and shows the ridge fully drawn.

## Writing
Sentence case; plain verbs; the button says what happens ("Create account", "Get recommendations"). No arrows glued to link text, no middle-dot-joined meta strings: related facts sit in separate spans with a gap. Errors say what went wrong and what to do; empty states say what will appear there.
