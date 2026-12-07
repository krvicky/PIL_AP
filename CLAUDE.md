# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project status

This is **Invoice Audit Workbench**, a front-end-only clickable prototype of an AI-agent-driven AP invoice audit tool for a container shipping line. It uses mock data, with no backend and no real AI calls. Tiger Analytics built it from the PIL "AI for Process – Invoice Audit POC" deck. [existing_AP_demo_brief.md](existing_AP_demo_brief.md) describes an earlier, separate demo. Do not copy its dark styling.

## Commands

- `npm install`: install dependencies (run once).
- `npm run dev`: start the Vite dev server.
- `npm run build`: type-check (`tsc --noEmit`), then build for production into `dist/`.
- `npm run lint`: type-check only. ESLint is not configured yet.
- There are no automated tests yet.

## Architecture

- Stack: React 18, Vite, TypeScript, Tailwind v3, React Router v6, Zustand, Recharts and lucide-react.
- `src/config.ts` holds `APP_NAME` and the other app-wide constants. Never hard-code the app name.
- `src/types.ts` holds all domain types.
- `src/data/` holds the typed seed files.
  - `checks.ts` has `buildChecks()`, which passes every check unless a check id is overridden.
  - `invoices.ts` builds the invoices and their GRNs from short specs.
  - `getSeed()` in `index.ts` returns a deep clone of the seed data.
- `src/store/useStore.ts` is the single Zustand store. It is persisted to localStorage under the key `iaw-demo-state-v1`. The pipeline simulation is not persisted.
  - Every action that changes an invoice's status lives in this store and logs an `AuditEvent`.
  - `resetDemo()` restores the seed data.
  - `selectors.ts` holds the derived values: tab counts, PO balance and discount tiers.
- `src/components/ui/` holds the shared design-guide components. Build new screens from them.
- `src/components/invoice/` holds the parts of the invoice detail screen.
- `src/layout/` holds `AppShell` and `nav.ts`. `nav.ts` defines the nav for each persona and takes the persona from the URL prefix.
- `src/pages/{admin,analyst,manager}/` has one file per route. The routes are defined in `src/router.tsx`.
- Invoice images load from `public/samples/invoices/<invoice-no>.png`. If an image is missing, the app renders a placeholder document from the invoice data.
- `tailwind.config.js` replaces Tailwind's colour palette with the guide's `ta-*` tokens instead of extending it, so Tailwind's default colours, including blue, are not available.

## Design guide (mandatory for all UI)

[TIGER_DESIGN_GUIDE.md](TIGER_DESIGN_GUIDE.md) is the source of truth for every screen, component, chart and diagram. Read it before you build any UI, and use its checklist in §9 before you call a screen finished. The hex values and fonts come from the official Tiger Analytics template, so use them exactly and never substitute similar colours or fonts. Copy the CSS variables (§8.1) or the Tailwind theme (§8.2) instead of redefining colours.

These rules are the easiest to get wrong:
- Use a light theme only: white background, with `#F7901D` orange as the only brand accent (about 10% of the screen). Never use blue or purple primaries, Tailwind or shadcn default blue, or dark mode first.
- Fonts: Poppins Medium for titles, Calibri for body text (Carlito as the web fallback), and Arial for diagram text. Never use Inter, Roboto or system-ui as the primary font.
- Workflow and process diagrams must use the fixed legend: Agent Action `#C4FEE8`, Human-in-the-Loop `#FFF2CC`, Manual `#D3D3D3`, swimlane borders `#683C0C`, orange arrows for agentic flow and black arrows for manual flow.
- Invoice status colours: Extracted/Passed `#05C97F`, Needs review `#FFBE02`, Processing `#F7901D`, Failed `#FE5304`, Pending `#AEAEAF`. Show status as dots or chips, never as full-row colouring.
- Never recreate the Tiger Analytics logo. Use the official asset. If no asset is available, use the placeholder `/assets/tiger-analytics-logo.svg` and tell the user.
- Use the orange arc gradient only once, as decoration (landing page or empty state). Never use it on buttons or text.
- Design screens at 1440×810 or 1920×1080 so that screenshots fit into 16:9 Tiger decks.
