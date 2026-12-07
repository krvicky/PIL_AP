# Tiger Analytics Design Guide — PIL Invoice Extraction Demo

> **For Claude Code:** Follow this guide for every UI screen, component, chart and diagram in this project.
> The guide comes from the official Tiger Analytics PowerPoint template (the PIL "AI for Process – Invoice Audit POC" deck).
> All hex values and font names were extracted directly from that deck, so do not substitute "close enough" colours or fonts.

---

## 1. Design principles (the "feel")

1. **White canvas, orange accent.** Backgrounds are white. Orange is the only brand colour, so use it sparingly for emphasis: titles on hero screens, section headers, primary buttons, active states and key numbers.
2. **Charcoal and greys do the structural work.** Secondary headers, panels and process boxes use greys. Never use a second saturated brand colour.
3. **Flat and clean.** Flat fills, no shadows (or at most a very subtle one), no glossy gradients. The one exception is the signature orange arc gradient (see §5).
4. **Rectangular blocks with light rounding.** Header "pills" and boxes have small corner radii (4–6px). Large containers can go up to 12px.
5. **Visual over text.** Use flow diagrams, swimlanes, cards and numbered steps instead of paragraphs.

---

## 2. Colour palette

### 2.1 Core brand colours

| Token | Hex | Use |
|---|---|---|
| `--ta-orange` | **`#F7901D`** | **Primary brand colour.** Hero titles, primary section-header bars, primary buttons, active tabs, arrows, accent lines, step numbers, key metrics |
| `--ta-orange-deep` | `#FE5304` | Dark end of the signature arc gradient only. Do not use for text or buttons |
| `--ta-orange-light` | `#F9B66B` | Light orange. Secondary accents and hover tints |
| `--ta-peach` | `#FABC75` | Soft orange. Light end of the gradient, tags, timeline dots |
| `--ta-orange-tint` | `#FDE9D2` | Very light orange background for highlighted containers (for example, the roadmap panel) |
| `--ta-orange-tint-2` | `#FEF5EC` | Faintest orange wash for hover rows or selected-row backgrounds |

### 2.2 Neutrals

| Token | Hex | Use |
|---|---|---|
| `--ta-black` | `#000000` | Primary text, slide/page titles |
| `--ta-charcoal` | **`#4F4F4F`** | Secondary header bars (for example, "Key Challenges", "Activities in scope"), dark icons, footer link text |
| `--ta-grey-700` | `#595959` | Muted body text |
| `--ta-grey-600` | `#959595` | Disabled text, captions |
| `--ta-grey-500` | `#AEAEAF` | Tertiary header bars (for example, "Objectives"), dividers, icon strokes |
| `--ta-grey-400` | `#B9B9B9` | Large content panels on dense slides |
| `--ta-grey-300` | `#D3D3D3` | Process-flow boxes for **manual** steps, legend chip "Manual" |
| `--ta-grey-200` | `#D9D9D9` | Borders |
| `--ta-grey-150` | `#EBEBEB` | Date/label chips, subtle boxes |
| `--ta-grey-100` | `#F2F2F2` | Card backgrounds, inner panels |
| `--ta-grey-50` | `#F5F5F5` | Side panel / left rail background (for example, the TOC slide's left panel) |
| `--ta-white` | `#FFFFFF` | Page background |

### 2.3 Process-diagram semantic colours (important for this demo)

The deck's TO-BE agentic workflow uses a fixed legend. **Reuse this legend exactly** in any process map, swimlane, workflow or status view in the demo:

| Meaning | Fill | Border/text |
|---|---|---|
| **Agent Action** (AI agent step) | `#C4FEE8` (mint) | text `#000000` |
| **Human-in-the-Loop (review & approval)** | `#FFF2CC` (pale yellow) | text `#000000` |
| **Manual** step | `#D3D3D3` (grey) | text `#000000` |
| Agent group container / swimlane border | none | `#683C0C` (dark brown), 1.5–2px |
| Decision diamond | white or `#D3D3D3` | `#683C0C` (dark brown) |
| Flow arrows | — | `#F7901D` (orange) for agentic flow, `#000000` for manual flow |
| Back-and-forth / feedback arrows | — | dashed, same colour as above |

### 2.4 Supporting accent colours (use only for categorical distinction)

These appear in the deck only as the TOC section markers. Use them **only** when you need to tell 4–5 categories apart (for example, invoice status, agent type or section markers). Never use them as background or brand colours.

| Token | Hex |
|---|---|
| `--ta-accent-peach` | `#FABC75` |
| `--ta-accent-orange` | `#F7901D` |
| `--ta-accent-charcoal` | `#4F4F4F` |
| `--ta-accent-green` | `#05C97F` |
| `--ta-accent-yellow` | `#FFBE02` |

**Suggested status mapping for invoice extraction:**
- Extracted / Passed → `#05C97F`
- Needs review → `#FFBE02`
- In progress / Processing → `#F7901D`
- Failed / Exception → `#FE5304`
- Pending / Not started → `#AEAEAF`

### 2.5 Colour usage ratio
Roughly **75% white, 15% greys/black text, 10% orange**. If a screen looks predominantly orange, there is too much orange.

---

## 3. Typography

> **Approved deviations for the Invoice Audit Workbench (December 2026).** Calibri and Carlito read poorly on screen, so this app uses:
> - Body text: **IBM Plex Sans** (400, 500 and 600). IDs: **IBM Plex Mono** 500. Numbers use tabular figures.
> - A named type scale in rem (px at a 16px root): caption 13/18, sm 14/20, base 15/22, md 17/24, lg 26/32, xl 30/36, 2xl 34/40, display 48/56. The root font size is fluid, 15px at 1440 wide and 17px at 1920, so text stays readable on large monitors.
> - Page titles are orange (`#F7901D`) Poppins, so every screen carries the orange-on-white signature.
> - White cards with a hairline `#EBEBEB` border on a `#F5F5F5` canvas, in place of the §4.2 grey cards. Table headers are light grey (`#F5F5F5`) with uppercase caption labels, in place of the charcoal header bars.
>
> Everything else in this guide still applies: Poppins titles, the colours, status colours, the workflow legend, and Arial in diagrams.

The deck uses three typefaces, each with a clear role.

| Role | Font | Weight | Notes |
|---|---|---|---|
| **Display / titles / section headings** | **Poppins** | Medium (500) | Slide titles, page titles, hero text, card titles |
| Hero subtitle, large display | Poppins | Regular (400) | Subtitles, "Thank You" style display text |
| **Body, bullets, labels, table text** | **Calibri** | Regular (400) and Bold (700) | All running text, bullet lists, header-bar labels (bold, white) |
| Diagram / flowchart box text | Arial | Regular, Bold, Italic | Process-flow boxes, diagram labels, footnotes in italics |

### 3.1 Web font stacks

Poppins is on Google Fonts. Calibri is not a web font, so use the metric-compatible open alternative **Carlito** as the fallback.

```css
@import url('https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600&display=swap');
/* Carlito is metric-compatible with Calibri */
@import url('https://fonts.googleapis.com/css2?family=Carlito:wght@400;700&display=swap');

--font-display: 'Poppins', 'Segoe UI', sans-serif;
--font-body: Calibri, 'Carlito', 'Segoe UI', Arial, sans-serif;
--font-diagram: Arial, 'Helvetica Neue', Helvetica, sans-serif;
```

### 3.2 Type scale

The deck is 960×540pt. These values are translated to a 1440px-wide web UI:

| Element | Font | Size (web) | Deck size | Colour |
|---|---|---|---|---|
| Hero title (landing/cover) | Poppins Medium | 48–56px | 40pt | `#F7901D` |
| Hero subtitle | Poppins Regular | 20px | 16pt | `#000000` |
| Page / slide title | Poppins Medium | 28px | 22pt | `#000000` |
| Section heading | Poppins Medium | 22px | 18–20pt | `#000000` |
| Header-bar label (on coloured bar) | Calibri Bold | 16–18px | 13–16pt | `#FFFFFF` |
| TOC / list item emphasis | Calibri Bold | 18px | 18pt | `#000000` |
| Body / bullets | Calibri Regular | 15–16px | 13–16pt | `#000000` |
| Small body / table cells | Calibri Regular | 13–14px | 11–12pt | `#000000` |
| Diagram box text | Arial Regular | 12–13px | 10–12pt | `#000000` |
| Footnote / caption | Arial Italic or Calibri | 11px | 9–11pt | `#000000` / `#595959` |
| Legal footer | Calibri | 10px | 8pt | `#000000` |
| Big CTA / accent line | Poppins Medium | 18–20px | 18pt | `#F7901D` |

**Rules**
- Titles are **sentence case** or title case. Never use all caps, except for acronyms such as AS-IS, TO-BE, PoC and PIC.
- Body text is black (`#000000`), not grey. Use grey only for secondary or muted text.
- Bullets are small round bullets with a hanging indent. Keep bullets short (1–2 lines).
- Bold Calibri is used for inline emphasis and for numbered step titles (for example, "1. Identification (Filtering)").

---

## 4. Components (from the deck → web)

### 4.1 Section header bar (the most recognisable element)
A filled rectangle with a **small icon to its left**, white bold Calibri label inside, and 4px corner radius.

There are three tiers. Use them in this order of importance:
1. **Primary**: background `#F7901D` (for example, "Business Background", "POC Outcome", solution-component headers)
2. **Secondary**: background `#4F4F4F` (for example, "Key Challenges", "Activities in scope for automation")
3. **Tertiary**: background `#AEAEAF` (for example, "Objectives", "Background of the inaccuracy")

```css
.ta-header-bar { display:inline-flex; align-items:center; gap:8px;
  padding:6px 14px; border-radius:4px; color:#fff;
  font: 700 16px var(--font-body); }
.ta-header-bar--primary   { background:#F7901D; }
.ta-header-bar--secondary { background:#4F4F4F; }
.ta-header-bar--tertiary  { background:#AEAEAF; }
```

### 4.2 Cards / content panels
- Light card: background `#F2F2F2`, no border, radius 6px, padding 16–20px.
- Dense panel: background `#B9B9B9` with an inner `#F2F2F2` card. Use this only for heavy-content comparison layouts.
- Highlight container: background `#FDE9D2`, 1.5px border `#683A06`, radius 12px. Use it for one hero block per screen (for example, a roadmap or KPI summary).

### 4.3 Numbered steps
- Number badge: orange `#F7901D` square or chevron with a white number (Arial/Calibri 18px). Next to it, the step title in black.
- Phase chevrons (timeline): arrow-shaped bars. The **active/current phase is `#F7901D`**, the next phase is `#4F4F4F`, and later phases are `#AEAEAF`. Each chevron has a white circled number, a white label and a light icon at the right end. Below each chevron, a duration chip has background `#EBEBEB` and bold black text.

### 4.4 Chips / tags
- Neutral chip: background `#EBEBEB`, black Poppins or Calibri 12–13px, radius 2–4px (as with the date chip on the cover).
- Legend chips: rectangles with fills from §2.3 and a thin dark border.

### 4.5 Buttons (extrapolated for web UI)
- Primary: background `#F7901D`, white text, Calibri Bold, radius 4px. On hover use `#E5800F` or overlay 8% black.
- Secondary: white background, 1px `#F7901D` border, orange text.
- Tertiary/ghost: `#4F4F4F` text, no border; on hover use background `#F2F2F2`.
- Destructive: use `#FE5304` sparingly.

### 4.6 Tables (extrapolated)
- Header row: background `#4F4F4F`, white Calibri Bold. Use `#F7901D` instead for one key table only.
- Rows: white. Use zebra `#F5F5F5` for wide tables, 1px `#D9D9D9` row dividers, and hover background `#FEF5EC`.
- Show status with coloured dots or chips from §2.4. Do not use full-row colouring.

### 4.7 Section divider "arrow"
The deck splits two-column content with a tall, thin **orange chevron/triangle** (`#F7901D`) that points right, from "challenges" to "objectives". Use it when showing a before → after or problem → outcome relationship.

### 4.8 Icons
- Thin-line outline icons (1.5px stroke) in black or `#4F4F4F`, with **orange `#F7901D` highlights**, for example check marks and accents.
- On the TOC, icons sit in a square frame with a 3px coloured bar on the left and top edges.
- Agent icons: a small orange robot/head glyph placed above or beside the agent's name label.

---

## 5. Brand signature elements (use on hero / landing / header areas)

1. **Orange arc**: a thick quarter-to-half circle stroke with a gradient from **`#FE5304` → `#F7901D` → `#FAB86C`** (deep orange-red at the bottom, peach at the top-right). It appears on the cover (bottom-right sweeping up) and the closing slide (top-left). In the web demo, use it once, on the landing/login screen or an empty state, as an SVG.
   ```css
   background: linear-gradient(20deg, #FE5304 0%, #F7901D 45%, #FAB86C 100%);
   ```
2. **Corner quarter-circle with halftone dots**: every content slide has a small orange quarter-circle (about 40px) in the **top-left corner**, with a dotted halftone texture fading to transparent. On web, a small decorative corner mark in the top-left of the app header or page.
3. **Footer rule**: a thin (2px) **orange `#F7901D` horizontal line** across the bottom of every page. It ends at the right edge in a short **dotted orange extension**, with the page number above that end in small black text. On web, a 2px orange line under the top nav bar, or at the bottom of report/print views.
4. **Logo**: the "Tiger Analytics" wordmark is a two-line serif wordmark with an orange accent on the "A". It sits top-right on cover and closing screens. **Use the official logo file asset**. Do not recreate it in text or SVG. Put it in the top-left of the app navbar. If no asset is available, leave a placeholder `<img src="/assets/tiger-analytics-logo.svg">` and flag it.
5. **Legal line**: "Tiger Analytics Inc. © 2025. All Rights Reserved." in Calibri 10px black, bottom-left on cover/landing screens.

---

## 6. Layout & spacing

- **Grid:** generous white space. Use a 12-column grid with 24px gutters, and page side padding of 40–48px (the deck uses about a 4% margin).
- **Title placement:** the page title sits top-left, about 40px from the top, and is left-aligned. No centred titles except on the closing screen.
- **Columns:** most content slides are 2- or 3-column layouts, with equal-width columns, each topped by a section header bar (§4.1).
- **Left rail:** a pale grey (`#F5F5F5`) left panel works as navigation or a contents area (as on the TOC slide). Use it for the app's sidebar.
- **Spacing scale:** 4, 8, 12, 16, 24, 32, 48px.
- **Radii:** 4px (bars, chips, buttons), 6px (cards), 12px (hero container).
- **Shadows:** none by default. If needed for floating elements (modals, dropdowns), use `0 2px 8px rgba(0,0,0,0.08)`.
- **Aspect:** the presentation is 16:9. Design demo screens at 1440×810 or 1920×1080 so screenshots drop cleanly into Tiger decks.

---

## 7. Charts & data visualisation

- Series order: `#F7901D`, `#4F4F4F`, `#AEAEAF`, `#FABC75`, `#05C97F`, `#FFBE02`.
- A single-series chart is always orange `#F7901D`.
- For "highlight one, mute the rest", use orange for the highlight and `#D3D3D3` for the others.
- Gridlines `#EBEBEB`, axis text Calibri 12px `#595959`, chart title Poppins Medium 16px black.
- KPI tiles: big number in Poppins Medium 32–40px `#F7901D`, label below in Calibri 13px `#4F4F4F`, tile background `#F2F2F2`.

---

## 8. Drop-in tokens

### 8.1 CSS variables
```css
:root {
  /* Brand */
  --ta-orange: #F7901D;
  --ta-orange-deep: #FE5304;
  --ta-orange-light: #F9B66B;
  --ta-peach: #FABC75;
  --ta-orange-tint: #FDE9D2;
  --ta-orange-tint-2: #FEF5EC;
  --ta-brown: #683C0C;

  /* Neutrals */
  --ta-black: #000000;
  --ta-charcoal: #4F4F4F;
  --ta-grey-700: #595959;
  --ta-grey-600: #959595;
  --ta-grey-500: #AEAEAF;
  --ta-grey-400: #B9B9B9;
  --ta-grey-300: #D3D3D3;
  --ta-grey-200: #D9D9D9;
  --ta-grey-150: #EBEBEB;
  --ta-grey-100: #F2F2F2;
  --ta-grey-50:  #F5F5F5;
  --ta-white: #FFFFFF;

  /* Workflow semantics */
  --ta-agent: #C4FEE8;
  --ta-hitl: #FFF2CC;
  --ta-manual: #D3D3D3;

  /* Categorical / status */
  --ta-green: #05C97F;
  --ta-yellow: #FFBE02;

  /* Type */
  --font-display: 'Poppins', 'Segoe UI', sans-serif;
  --font-body: Calibri, 'Carlito', 'Segoe UI', Arial, sans-serif;
  --font-diagram: Arial, 'Helvetica Neue', Helvetica, sans-serif;

  --ta-gradient-arc: linear-gradient(20deg, #FE5304 0%, #F7901D 45%, #FAB86C 100%);
}
```

### 8.2 Tailwind config (if the project uses Tailwind)
```js
// tailwind.config.js → theme.extend
colors: {
  ta: {
    orange: '#F7901D', 'orange-deep': '#FE5304', 'orange-light': '#F9B66B',
    peach: '#FABC75', tint: '#FDE9D2', 'tint-2': '#FEF5EC', brown: '#683C0C',
    charcoal: '#4F4F4F',
    grey: { 50:'#F5F5F5',100:'#F2F2F2',150:'#EBEBEB',200:'#D9D9D9',300:'#D3D3D3',
            400:'#B9B9B9',500:'#AEAEAF',600:'#959595',700:'#595959' },
    agent: '#C4FEE8', hitl: '#FFF2CC', manual: '#D3D3D3',
    green: '#05C97F', yellow: '#FFBE02',
  },
},
fontFamily: {
  display: ['Poppins', 'Segoe UI', 'sans-serif'],
  body: ['Calibri', 'Carlito', 'Segoe UI', 'Arial', 'sans-serif'],
  diagram: ['Arial', 'Helvetica Neue', 'Helvetica', 'sans-serif'],
},
borderRadius: { bar: '4px', card: '6px', hero: '12px' },
```

---

## 9. Do / Don't checklist (verify before finishing any screen)

**Do**
- ✅ Use white backgrounds and `#F7901D` as the single brand accent
- ✅ Use Poppins Medium for titles and Calibri (Carlito fallback) for body text
- ✅ Use section header bars in the orange → charcoal → grey hierarchy
- ✅ Use the mint/yellow/grey legend for Agent / Human-in-the-loop / Manual steps
- ✅ Add the thin orange rule and keep the top-left corner accent subtle
- ✅ Keep text black, concise and bulleted, and prefer visuals

**Don't**
- ❌ No blue, purple or teal primary colours. No default Tailwind/shadcn blue (`#3B82F6`, etc.)
- ❌ No dark-mode-first designs. The brand is light, with white backgrounds
- ❌ No heavy drop shadows, glassmorphism or neon glows
- ❌ No Inter, Roboto or system-ui as the primary typeface
- ❌ Don't use the arc gradient on buttons or text. It is decorative only
- ❌ Don't recreate the Tiger Analytics logo. Use the official asset
- ❌ Don't fill large areas with orange. Orange is an accent, not a background (the one exception is the pale `#FDE9D2` tint)
