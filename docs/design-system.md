# Design System — Colors & Foundations

Reference only — nothing in this file has been applied to code yet. When UI work starts (per `plan-full.md`), these tokens get pasted into a Tailwind v4 `@theme` block in `src/app/globals.css`.

## Why these hues

- **Accent — blue** (`H 255`). Reads as trustworthy/academic, is the brand color, and owns every interactive/selected state across admin, teacher, and student screens alike.
- **AI accent — violet** (`H 300`, 45° from blue). A second deliberate hue because AI-touched UI genuinely needs to be told apart from ordinary actions at a glance: the AI help widget, "AI feedback" labels, `ai_usages` indicators. 45° of OKLCH hue keeps it unmistakably a different color, not a shade of the brand blue.
- **Status hues** — danger red (`H 25`), warning amber (`H 75`), success green (`H 150`). Each sits 45°+ from the accent and from each other (minimum required is 15°), so no status can be misread as "the brand" or as a different status.
- **Neutral** is cool-tinted toward the accent's own hue (`H 255`, chroma ≈ 0–0.005 — "enough to measure, not enough to name"), which is a deliberate stylistic pairing with the blue accent, not a correction.
- **Roles are not color-coded.** Admin/teacher/student are separated structurally (different route groups, different nav), not by a "role color." A role ramp would be a ramp nothing meaningfully imports — color is reserved for state and emphasis, which is what users actually need to distinguish at a glance.

## Notation

Written in `oklch()` because this is a new system and the project is already on Tailwind v4, whose own default palette is defined in OKLCH. Hex is given alongside every value for quick reference — the hex is derived from the OKLCH value, not the other way around.

## Primitives (light appearance)

Computed with `culori`, holding hue constant per ramp, lightness spaced finer at the light end (~0.04–0.05 apart from `50`–`200`) and wider mid-ramp (~0.08–0.10), chroma peaking at `600` and falling off at both ends.

```css
@theme {
  /* Neutral — cool-tinted gray, carries backgrounds/borders/body text */
  --color-neutral-50:  oklch(0.985 0.000 255);  /* #fafafa */
  --color-neutral-100: oklch(0.950 0.000 255);  /* #eeeeef */
  --color-neutral-200: oklch(0.900 0.001 255);  /* #dddede */
  --color-neutral-300: oklch(0.830 0.002 255);  /* #c6c7c8 */
  --color-neutral-400: oklch(0.740 0.003 255);  /* #aaabac */
  --color-neutral-500: oklch(0.645 0.004 255);  /* #8c8e90 */
  --color-neutral-600: oklch(0.550 0.005 255);  /* #707274 */
  --color-neutral-700: oklch(0.470 0.005 255);  /* #595b5d */
  --color-neutral-800: oklch(0.400 0.004 255);  /* #46484a */
  --color-neutral-900: oklch(0.330 0.003 255);  /* #343537 */
  --color-neutral-950: oklch(0.240 0.002 255);  /* #1f1f20 */

  /* Accent — brand blue. Interactive + selected states everywhere. */
  --color-accent-50:  oklch(0.985 0.006 255);   /* #f8fafe */
  --color-accent-100: oklch(0.950 0.015 255);   /* #e8eff9 */
  --color-accent-200: oklch(0.900 0.030 255);   /* #d1dff2 */
  --color-accent-300: oklch(0.830 0.057 255);   /* #afcaed */
  --color-accent-400: oklch(0.740 0.105 255);   /* #7daeec */
  --color-accent-500: oklch(0.645 0.162 255);   /* #408eed */
  --color-accent-600: oklch(0.550 0.181 255);   /* #006fd7 — solid fill */
  --color-accent-700: oklch(0.470 0.155 255);   /* #0059ae — solid fill hover / low-contrast text */
  --color-accent-800: oklch(0.400 0.132 255);   /* #00468c */
  --color-accent-900: oklch(0.330 0.095 255);   /* #0b3565 — high-contrast text */
  --color-accent-950: oklch(0.240 0.057 255);   /* #0a203a */

  /* AI — violet. Only for AI-touched UI: help widget, AI feedback, ai_usages indicators. */
  --color-ai-50:  oklch(0.985 0.006 300);       /* #fbf9fe */
  --color-ai-100: oklch(0.950 0.017 300);       /* #f0ecf8 */
  --color-ai-200: oklch(0.900 0.034 300);       /* #e1d9f2 */
  --color-ai-300: oklch(0.830 0.063 300);       /* #cdbfeb */
  --color-ai-400: oklch(0.740 0.116 300);       /* #b69ae9 */
  --color-ai-500: oklch(0.645 0.178 300);       /* #a06fe8 */
  --color-ai-600: oklch(0.550 0.210 300);       /* #8747d7 — solid fill */
  --color-ai-700: oklch(0.470 0.193 300);       /* #6e32b4 — solid fill hover / text */
  --color-ai-800: oklch(0.400 0.151 300);       /* #562b8b */
  --color-ai-900: oklch(0.330 0.105 300);       /* #3f2562 */
  --color-ai-950: oklch(0.240 0.063 300);       /* #241738 */

  /* Danger — overdue, destructive actions, failed states */
  --color-danger-50:  oklch(0.985 0.006 25);    /* #fef9f8 */
  --color-danger-100: oklch(0.950 0.015 25);    /* #f9ebe9 */
  --color-danger-200: oklch(0.900 0.030 25);    /* #f2d7d4 */
  --color-danger-600: oklch(0.550 0.190 25);    /* #c92f33 — solid fill */
  --color-danger-700: oklch(0.470 0.175 25);    /* #a71922 — text */

  /* Warning — submitted/pending review, deadlines approaching */
  --color-warning-50:  oklch(0.985 0.005 75);   /* #fcfaf6 */
  --color-warning-100: oklch(0.950 0.014 75);   /* #f4ede5 */
  --color-warning-200: oklch(0.900 0.027 75);   /* #e9dccb */
  --color-warning-600: oklch(0.550 0.116 75);   /* #986600 — solid fill */
  --color-warning-800: oklch(0.400 0.084 75);   /* #624000 — text on warning-50 */

  /* Success — scored, passed, complete */
  --color-success-50:  oklch(0.985 0.005 150);  /* #f8fbf8 */
  --color-success-100: oklch(0.950 0.013 150);  /* #e9f1ea */
  --color-success-200: oklch(0.900 0.026 150);  /* #d3e3d5 */
  --color-success-600: oklch(0.550 0.151 150);  /* #00893d — solid fill */
  --color-success-700: oklch(0.470 0.129 150);  /* #006e30 — text */
}
```

Status ramps only carry the four steps each product state actually needs (subtle background, border, solid fill, text) — not the full 11, per "status ramps need fewer steps than the accent."

## Primitives (dark appearance)

Not a reversal — chroma is pulled down a notch from light mode (the same color reads as neon on near-black), per the skill's dark-mode guidance.

```css
@media (prefers-color-scheme: dark) {
  @theme {
    --color-neutral-50:  oklch(0.985 0.000 255);
    --color-neutral-900: oklch(0.330 0.002 255);  /* #353536 — bg-surface */
    --color-neutral-950: oklch(0.240 0.001 255);  /* #1f1f20 — bg-page */

    --color-accent-300: oklch(0.830 0.048 255);   /* #b3c9e7 — text on dark */
    --color-accent-600: oklch(0.550 0.160 255);   /* #2171cc — solid fill */

    --color-ai-300: oklch(0.830 0.051 300);       /* #ccc0e4 — text on dark */
    --color-ai-600: oklch(0.550 0.170 300);       /* #8254c4 — solid fill */

    --color-danger-300: oklch(0.830 0.048 25);    /* #e5bcb8 */
    --color-danger-600: oklch(0.550 0.160 25);    /* #bd413f */

    --color-warning-300: oklch(0.830 0.045 75);   /* #d9c4a8 */

    --color-success-300: oklch(0.830 0.042 150);  /* #b5cfb9 */
    --color-success-600: oklch(0.550 0.140 150);  /* #1c8742 */
  }
}
```

No theme toggle is planned yet (nothing in `plan-full.md` mentions one), so `prefers-color-scheme` alone is the right switching mechanism for now. If a manual light/dark toggle gets added later, this needs to move to a `.dark` class instead — don't mix both mechanisms.

## Semantic tokens

Components reference *only* this tier, never the primitives directly.

```css
@theme {
  /* Surfaces */
  --color-bg-page: var(--color-neutral-50);
  --color-bg-surface: #ffffff;
  --color-bg-sunken: var(--color-neutral-100);
  --color-bg-overlay-scrim: color-mix(in oklab, var(--color-neutral-950) 50%, transparent);

  /* Text */
  --color-text-primary: var(--color-neutral-900);
  --color-text-secondary: var(--color-neutral-700);
  --color-text-disabled: var(--color-neutral-400);
  --color-text-on-accent: #ffffff;

  /* Borders */
  --color-border-subtle: var(--color-neutral-200);
  --color-border: var(--color-neutral-300);
  --color-border-strong: var(--color-neutral-400);
  --color-border-focus: var(--color-accent-600);

  /* Accent */
  --color-accent-subtle: var(--color-accent-50);
  --color-accent-border: var(--color-accent-300);
  --color-accent-solid: var(--color-accent-600);
  --color-accent-solid-hover: var(--color-accent-700);
  --color-accent-text: var(--color-accent-700);

  /* AI */
  --color-ai-subtle: var(--color-ai-50);
  --color-ai-border: var(--color-ai-300);
  --color-ai-solid: var(--color-ai-600);
  --color-ai-solid-hover: var(--color-ai-700);
  --color-ai-text: var(--color-ai-700);

  /* Status: danger / warning / success, each the 4 roles it needs */
  --color-danger-subtle: var(--color-danger-50);
  --color-danger-border: var(--color-danger-200);
  --color-danger-solid: var(--color-danger-600);
  --color-danger-text: var(--color-danger-700);

  --color-warning-subtle: var(--color-warning-50);
  --color-warning-border: var(--color-warning-200);
  --color-warning-solid: var(--color-warning-600);
  --color-warning-text: var(--color-warning-800);

  --color-success-subtle: var(--color-success-50);
  --color-success-border: var(--color-success-200);
  --color-success-solid: var(--color-success-600);
  --color-success-text: var(--color-success-700);
}

@media (prefers-color-scheme: dark) {
  @theme {
    --color-bg-page: var(--color-neutral-950);
    --color-bg-surface: var(--color-neutral-900);
    --color-bg-sunken: var(--color-neutral-800);

    --color-text-primary: var(--color-neutral-50);
    --color-text-secondary: var(--color-neutral-200);
    --color-text-disabled: var(--color-neutral-600);

    --color-border-subtle: var(--color-neutral-800);
    --color-border: var(--color-neutral-700);
    --color-border-strong: var(--color-neutral-600);

    --color-accent-text: var(--color-accent-300);
    --color-ai-text: var(--color-ai-300);
    --color-danger-text: var(--color-danger-300);
    --color-warning-text: var(--color-warning-300);
    --color-success-text: var(--color-success-300);
  }
}
```

## Mapping the app's actual states to tokens

These are the states named in `plan-full.md` / the data model (`projects.publishDate`, `submissions.score`+`feedback`, deadlines) — each gets exactly one token pair, no color used for two meanings:

| State | Where it shows | Token |
| --- | --- | --- |
| Draft (unpublished project) | teacher's "my projects" list | `--color-bg-sunken` / `--color-text-secondary` (neutral, not a status color) |
| Published | project badge, student browse list | `--color-accent-subtle` bg / `--color-accent-text` |
| Submitted, awaiting review | student's "my results", teacher's queue | `--color-warning-subtle` bg / `--color-warning-text` |
| Scored / reviewed | student's "my results", teacher's history | `--color-success-subtle` bg / `--color-success-text` |
| Overdue (deadline passed, no submission) | student browse list, teacher oversight | `--color-danger-subtle` bg / `--color-danger-text` |
| AI help available / AI feedback present | student help widget, `aiFeedback` label, admin `ai_usages` view | `--color-ai-subtle` bg / `--color-ai-text`, or `--color-ai-solid` for the help button itself |

One colored primary action per screen still applies: on a submission review screen, "Save score" gets `--color-accent-solid`; "Ask AI" gets `--color-ai-solid`; everything else stays neutral. They can coexist because they're two distinct actions, not two peers competing for primary emphasis.

## Contrast — measured, not estimated

Computed with `culori`'s WCAG 2 contrast function against the actual token pairs above. APCA was not computed (no APCA library available in this pass) — flagged as **Not verified** rather than estimated.

**Light mode:**

| Pair | Ratio | Needs |
| --- | --- | --- |
| `text-primary` on `bg-page` | 11.76:1 | 4.5:1 ✅ |
| `text-secondary` on `bg-page` | 6.53:1 | 4.5:1 ✅ |
| `text-primary` on `bg-surface` | 12.28:1 | 4.5:1 ✅ |
| `accent-text` on `bg-page` | 6.62:1 | 4.5:1 ✅ |
| white on `accent-solid` (600) | 4.94:1 | 4.5:1 ✅ |
| `ai-text` on `bg-page` | 7.24:1 | 4.5:1 ✅ |
| white on `ai-solid` (600) | 5.37:1 | 4.5:1 ✅ |
| white on `danger-solid` (600) | 5.33:1 | 4.5:1 ✅ |
| `danger-text` on `bg-page` | 7.17:1 | 4.5:1 ✅ |
| white on `warning-solid` (600) | 4.96:1 | 4.5:1 ✅ |
| `warning-text` (800) on `warning-subtle` (50) | 8.94:1 | 4.5:1 ✅ |
| white on `success-solid` (600) | 4.52:1 | 4.5:1 ✅ (tight — see note) |
| `success-text` on `bg-page` | 6.15:1 | 4.5:1 ✅ |

**Dark mode** (bg-page = `neutral-950`, bg-surface = `neutral-900`):

| Pair | Ratio | Needs |
| --- | --- | --- |
| `text-primary` on `bg-page` | 15.78:1 | 4.5:1 ✅ |
| `text-secondary` on `bg-page` | 12.24:1 | 4.5:1 ✅ |
| `text-primary` on `bg-surface` | 11.74:1 | 4.5:1 ✅ |
| `accent-text` on `bg-page` | 9.74:1 | 4.5:1 ✅ |
| white on `accent-solid` (600, dark) | 4.89:1 | 4.5:1 ✅ |
| `ai-text` on `bg-page` | 9.59:1 | 4.5:1 ✅ |
| white on `ai-solid` (600, dark) | 5.23:1 | 4.5:1 ✅ |
| `danger-text` on `bg-page` | 9.58:1 | 4.5:1 ✅ |
| white on `danger-solid` (600, dark) | 5.26:1 | 4.5:1 ✅ |
| `warning-text` on `bg-page` | 9.73:1 | 4.5:1 ✅ |
| `success-text` on `bg-page` | 9.87:1 | 4.5:1 ✅ |
| white on `success-solid` (600, dark) | 4.57:1 | 4.5:1 ✅ (tight) |

**Note on the two tight pairs:** white-on-`success-solid` passes AA by a small margin in both appearances (4.52:1 / 4.57:1, vs. a 4.5:1 floor). Fine for normal text today; if `success-solid` is ever used for large headline-style text instead of button labels, no change is needed since the large-text floor is only 3:1 — but don't lighten the green further without rechecking this pair.

**Not verified in this pass:** APCA Lc values; `prefers-contrast: more` variants (not authored yet — add when accessibility pass happens); anything rendered in an actual browser, since no UI exists yet to measure against real backgrounds, shadows, or translucency.

## Starting points for "other things" (lighter-weight, revisit when building screens)

- **Type scale** — a simple 6-step scale is enough for this app's screen inventory (dashboard, lists, detail/review, forms): `text-sm` (13px, meta/labels), `text-base` (15px, body), `text-lg` (18px, section headers), `text-xl` (22px, page titles), `text-2xl` (28px, dashboard stat numbers). No display-size type needed — this isn't a marketing site.
- **Spacing** — stick to Tailwind's default scale (4px base unit); no custom scale needed.
- **Radius** — one value, not per-component: `--radius-md: 0.5rem` for cards/inputs/buttons, `--radius-full` only for avatars/badges.
- **Icons** — not chosen yet. Pick one icon set before building the status badges above, since every status pairs its color with an icon or label per accessibility practice (color is never the only signal).

## Open items

- APCA contrast and `prefers-contrast: more` variants — defer to an accessibility pass once real screens exist.
- Icon library choice — needed before status badges (draft/published/submitted/scored/overdue) can be built with a non-color-only signal.
- If a manual theme toggle is ever added, switch the mechanism from `prefers-color-scheme` to a `.dark` class throughout — don't run both at once.
