# Stuck Candidates: design

Direction for every screen. It holds tokens, components and the reason behind each choice. Page copy and layout are in EXPERIENCE.md. Terms follow GLOSSARY.md.

> Reading this as: an internal triage tool for one office manager on a Monday morning, in a calm Swiss-corporate language where the data carries the color, dial **ENERGY 1 / RHYTHM 2 / MOTION 1**.

- **ENERGY 1**: this is a weekly chore tool. It should feel steady and trustworthy, not exciting.
- **RHYTHM 2**: screens follow one consistent shell. Each page breaks the grid once for the thing that matters: the stuck list on Results, the drop zone on Upload.
- **MOTION 1**: hover and press states, plus one purposeful movement: the side panel slides in from the right so she keeps her place in the cards grid. The Bubbles view (v1.1) is the documented exception. Its gathering motion *is* the visualization, and it stops completely under reduced motion.

## Identity

**The idea:** white paper and ink. Severity is the only loud color on the page, so when something is red, it's because a candidate has been waiting too long.

**Identity motif: the threshold notch.** Every place that shows how stuck an application is uses the same small mark: a thin track with a notch at the rule's threshold, and a fill that grows past it. It shows up in the table's Days overdue cell, the side panel bars, the Stuck rules settings preview and the legend. Once she learns it on one screen, she can read it everywhere.

**Logo.** A white track crosses a threshold notch and thickens past the limit on a brand blue square (`#FFFFFF` on `#1F4E8C`). The minimum size is 16px. `public/favicon.svg` supplies the browser mark and `src/components/Logo.astro` renders it inline.

**Focal point per screen:**
- **Upload:** the drop zone.
- **Results Table:** the first group's top row.
- **Results Cards:** the card with the most stuck applications, which sorts first.
- **Email draft:** the Copy body button.
- **Settings:** the table being edited.

## Color (60 / 30 / 10)

| Role | Share | Token | Hex | Why |
|---|---|---|---|---|
| Canvas | 60 | `--color-canvas` | `#FFFFFF` | The corporate white theme the owner asked for. Data reads best on plain paper. |
| Surface | 60 | `--color-surface` | `#F7F8FA` | Table header, panel body. Separates areas without a border. |
| Ink | 30 | `--color-ink` | `#1B2433` | Body text and numbers. 15.6:1 on canvas. A blue-black that's softer than pure black over long tables. |
| Ink muted | 30 | `--color-ink-muted` | `#4A5566` | Secondary text and labels. 7.6:1 on canvas, 6.9:1 on sidebar. |
| Sidebar | 30 | `--color-sidebar` | `#F2F4F7` | The shell. Quiet so the work area leads. |
| Line | 30 | `--color-line` | `#D9DEE6` | Dividers only (decorative, no contrast requirement). |
| Control edge | 30 | `--color-edge` | `#8A94A3` | Input and checkbox borders. 3.07:1, which meets the 3:1 non-text minimum. Never used for text. |
| Brand | 10 | `--color-brand` | `#1F4E8C` | Primary buttons, focus ring, current nav marker, links. White on it is 8.3:1. Deep blue is the one hue the severity scale never uses, so actions never look like warnings. |
| Brand hover | 10 | `--color-brand-hover` | `#183E70` | Hover and pressed state for brand controls. |

**Dose of brand blue:** one primary button per screen at most, the focus ring, the current nav marker and inline links. The logo also uses a brand blue square.

**Dark mode:** not shipped. The owner asked for a corporate white theme, and this is a daytime office tool. Every color is a token, so a dark theme can be added later without touching components.

### Severity scale (data color, not palette)

Severity is a **data encoding**, separate from the brand palette (R-29 counts brand colors). It's a continuous gradient computed from Days stuck and the rule's Threshold:

| Stop | Position | Token | Hex | Non-text contrast on white |
|---|---|---|---|---|
| On track | 0 days | `--sev-0` | `#2E7D4F` | 5.05:1 |
| Nearing | 80% of threshold | `--sev-1` | `#B7791F` | 3.64:1 (fills and borders only, **never text**) |
| Just stuck | at threshold | `--sev-2` | `#C2410C` | 5.18:1 |
| Very overdue | 14+ days overdue | `--sev-3` | `#A3161B` | 7.81:1 |

- Colors between stops are interpolated in OKLCH so the middle stays saturated instead of turning muddy brown.
- **Tints** for filled areas such as the initials stack and table row emphasis: `--sev-0-tint #E7F2EB`, `--sev-1-tint #FBF0D9`, `--sev-2-tint #FCE5D6`, `--sev-3-tint #F6DADB`. Ink on every tint is 11.9:1 or better.
- **Color is never the only signal.** Every severity color comes with a number ("13 days overdue") and the notch's fill length. The legend names the scale: *On track → Stuck → Very overdue*.
- Red and green are hard to tell apart for some readers, so the scale also moves from light to dark (green and red differ in lightness) and always pairs with length and a number.

## Typography

**Typeface: IBM Plex Sans**, one family, self-hosted.
- **Why this font:** it was drawn for corporate software, so it reads as serious and dependable without being cold. Its tabular figures line up day counts in columns. Being self-hosted means the app works offline, since it only ever runs locally.
- **Why not the defaults:** Fira Code, the ui-ux-pro-max suggestion, is a monospace from the default roster and would make the tool look like a developer console. We didn't pick Inter either, because nothing about this product calls for it.

| Token | Size / line height | Weight | Use |
|---|---|---|---|
| `--text-page` | 24 / 32 | 600 | One page title (`h1`) |
| `--text-section` | 18 / 26 | 600 | Manager group names, card names, dialog titles |
| `--text-body` | 15 / 22 | 400 | Table cells, body, form fields |
| `--text-label` | 13 / 18 | 500 | Column headers, field labels, legend |
| `--text-number` | 15 / 22 | 600, `tabular-nums` | Days stuck, Days overdue, counts |

- Sentence case everywhere. No uppercase labels with wide letter spacing.
- On phones, page titles step down to 20/28.

## Space, radius, elevation

- **Spacing scale (4px base):** 4 · 8 · 12 · 16 · 24 · 32 · 48.
  - Table cells use 12 by 16.
  - Groups are 32 apart.
  - Page padding is 32 on desktop and 16 on phones.
- **Radius:**
  - 6px for controls and table containers.
  - 10px for cards and dialogs.
  - Full circle only for initials in the stack, where each circle represents an application.
  - Nothing is pill-shaped.
- **Elevation:** everything sits flat with 1px lines. Shadow is reserved for things that float over the page:
  - The side panel and dialogs get `0 8px 24px rgb(27 36 51 / 0.14)`.
  - The row menu gets `0 4px 12px rgb(27 36 51 / 0.12)`.
  - Cards are flat with a line border, and lift on hover or keyboard focus to show which card will open.

## Icons

**Phosphor Icons, regular weight.**
- **Why this set:** its slightly heavier, even stroke matches Plex's sturdy shapes better than thin rounded sets. We also wanted to avoid the default Lucide look that shadcn ships with.
- **Where icons appear:** only where they carry meaning on their own:
  - "⋯" more actions (`DotsThree`)
  - close (`X`)
  - upload (`UploadSimple`)
  - copy (`Copy`)
  - download (`DownloadSimple`)
  - warning for Action needed (`WarningCircle`, always with its flag text)
- **Sidebar icons** (owner's request, to allow a compact rail): Upload `UploadSimple`, Results `HourglassMedium` (applications that waited too long), Email templates `EnvelopeSimple`, Settings `GearSix`, MCP `PlugsConnected`, collapse toggle `SidebarSimple`. The label always sits next to the icon when the sidebar is open.
- Every icon-only button has an `aria-label`, and the icon itself is `aria-hidden`.

## Components

Built on shadcn/ui primitives, restyled with the tokens above.

| Component | Spec |
|---|---|
| **App shell** | Sidebar 248px, `--color-sidebar`, with the 24px mark before the text wordmark in `--text-section` and a collapse button beside it. Destinations are grouped under quiet labels: **Weekly** (Upload, Results) and **Set up** (Email templates, Settings, MCP). Nav items are 44px tall, icon plus label. The current page gets a 3px brand bar on the left, a canvas fill and 600 weight, which marks real state, not decoration. **Collapsed** (≥ 900px): a 64px icon rail with the mark centered above the toggle; the wordmark and group labels hide, a line separates the groups, the current marker stays, and each label appears as a tooltip on hover and keyboard focus while remaining the link's accessible name. The toggle is a real button with `aria-expanded`; the choice is remembered in this browser and applied before first paint, so nothing jumps. Below 900px the sidebar becomes a top bar with the mark before the wordmark and a "Menu" button that opens a sheet: Escape closes it and focus returns to the button. |
| **Button: primary** | Brand fill, white text, 40px tall (44px hit area), 6px radius. Hover uses `--color-brand-hover`, and pressed shifts it down 1px. Disabled uses `--color-line` fill, `--color-ink-muted` text and `cursor: not-allowed`. One per screen. |
| **Button: secondary** | White fill, 1px `--color-edge` border, ink text. Used for Copy subject and Copy body. |
| **Button: quiet** | No border, ink-muted text, surface fill on hover. Used for "⋯", close, and "Next manager". |
| **Drop zone** | Full width of the content column, 200px tall, 2px dashed `--color-edge`, 10px radius. On drag-over the border turns brand blue and the surface fills. It's a real `<label>` for the file input, so it works by keyboard and click. |
| **Table** | Sticky column header on `--color-surface`. Rows are 48px with a 1px `--color-line` divider and no zebra striping. The group header row has the manager name, counts and the "Draft summary" secondary button. On phones each row reflows into a stacked card: name and Days overdue on top, the rest below. There's no horizontal scroll. |
| **Threshold notch** (motif) | A 96 by 6px track in `--color-line`, with a 2px ink notch at the threshold position and a fill in the severity color. Length is Days stuck relative to the threshold, capped at threshold + 14 days. The number always sits beside it. |
| **Severity number** | `--text-number` in ink, with a 10px severity square before it. The square is the color and the number is the meaning. |
| **Flag label** | `WarningCircle` icon in `--sev-2`, plus the flag text in ink on `--sev-2-tint`. 6px radius, not a pill. |
| **Manager card** | The owner suggested stacked cards. We draw them as straight sheets of white paper with 1px line borders and 10px corners. Behind the front card, each sheet sits 6px lower and 8px further in on each side. Show no sheets for zero stuck, one for 1 to 5, and two for 6 or more. Reserve 12px below every card. Inside the 20px padding, show the manager, stuck and active counts, initials stack, and worst case. The whole front card opens the side panel. On hover or keyboard focus it lifts 2px with the row-menu shadow. The sheets stay put. Reduced motion applies the change instantly. |
| **Bubbles** | On-track radius is 14px, flagged is 22px, and overdue is 14px plus 2.5px per day overdue, capped at 49px. Radii shrink proportionally above 55% chart area. Use a severity tint with a 2px severity border, the sev-0 pair for on track and a dashed sev-2 border with WarningCircle for flags. Initials appear at a radius of 18px or larger. Bubbles gather toward the center over about one second, with higher severity drawn closer, then stop. Reduced motion computes the settled layout synchronously before painting. |
| **Initials stack** | In a single row, 40px circles overlap by 12px with a 2px canvas ring between them, and each initial is centered in the part left uncovered. Need-action applications come first, followed by stuck applications (most overdue first), then on-track applications. Earlier circles sit on top. Use ink initials at label size and weight 600, a severity tint and a 2px severity border. Flags use sev-2 tint and a dashed sev-2 border. Show up to eight circles. Above eight, show seven initials and a surface-filled, edge-bordered +N circle counting the rest. The stack is decorative. The side panel lists the names. |
| **Side panel** | Comes in from the right, 480px wide (full width on phones), with the floating shadow. Title is the manager name. Action needed flags come first, then horizontal bars using the notch's color logic, growing left to right and sorted most overdue first. Escape and ✕ close it, focus is trapped while it's open, and focus returns to the card afterwards. Slides in over 200ms ease-out, and appears instantly under reduced motion. |
| **Row menu** | Opens from the "⋯" button or a right-click. Items: Draft email to candidate, Copy candidate details, Show in manager's list. Arrow keys move between items, Enter picks one, and Escape closes it. |
| **Email draft dialog** | 640px wide. Subject and body shown as read-only preview text. Buttons: Copy subject and Copy body (secondary), Download .eml (quiet), and "Next manager" (quiet). Copy feedback appears inline on the button ("Copied") for 2 seconds and is announced through a polite live region. |
| **Inline editable table** (Settings) | Cells become inputs on focus. Every input has a visible label (the column header acts as the label through `aria-labelledby`). A row-level "Remove" button is quiet with an accessible name. |
| **Agent banner** | A one-line bar under the page header: surface fill, ink text, brand-blue "View it" link and a ✕ to dismiss. It doesn't animate and doesn't push content while the user is reading. It appears in reserved space. |
| **States** | Empty, loading and error are written per page in EXPERIENCE.md. Loading uses skeleton rows only where the real table will sit, plus the text "Reading your file…". No bare spinners. |

## Accessibility baseline

- Text meets WCAG AA. Every pairing above was checked with the antislop contrast checker.
- **Focus:** 2px brand outline with a 2px offset on every focusable element. It's 7.5:1 or better on canvas and sidebar.
- **Cursor:** `cursor: pointer` on every enabled control, set once in the base layer. Disabled controls get `cursor: not-allowed`.
- **Touch:** tap targets are at least 44 by 44.
- **Zoom:** layout holds at 200% zoom and at 320px wide.
- **Semantics:** `<html lang="en">`, a unique `<title>` per page, landmarks (`header`, `nav`, `main`), one `h1` per page.
- **Motion:** all non-essential motion stops under `prefers-reduced-motion: reduce`.

## Breakpoints

Set where the content breaks, not by device:

| Width | Layout |
|---|---|
| ≥ 1100 | Sidebar plus a content column up to 1200px. Cards in 3 columns. |
| 900–1099 | Sidebar plus content. Cards in 2 columns. Table keeps all columns. Note and Score move under the candidate name. |
| < 900 | Top bar and Menu sheet. Cards in 1 column. Table rows become stacked cards. Side panel and dialogs go full width. |

## Open items for the owner

- **Dark mode:** left out because of the corporate white direction. Say so if you want a toggle. Tokens are ready for it.
