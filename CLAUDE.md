# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project status

This is **Invoice Processing Workbench**, a front-end-only clickable prototype of an AI-agent-driven AP invoice audit tool for a container shipping line. It uses mock data, with no backend and no real AI calls. Tiger Analytics built it from the PIL "AI for Process – Invoice Audit POC" deck. [existing_AP_demo_brief.md](existing_AP_demo_brief.md) describes an earlier, separate demo. Do not copy its dark styling.

On-screen text must never call the product a "demo" (no "demo data", no "Reset demo data" button). There is no reset button; `resetData()` exists for scripts only.

## Commands

- `npm install`: install dependencies (run once).
- `npm run dev`: start the Vite dev server.
- `npm run build`: type-check (`tsc --noEmit`), then build for production into `dist/`.
- `npm run lint`: type-check only. ESLint is not configured yet.
- `npm run verify:heroes`: checks every number, status and the H2 override flow of the seven hero invoices against the seed and the store. Run it after you change seed data. There are no other automated tests.

## Architecture

- Stack: React 18, Vite, TypeScript, Tailwind v3, React Router v6, Zustand, Recharts and lucide-react.
- `src/config.ts` holds `APP_NAME` and the other app-wide constants. Never hard-code the app name.
- `src/types.ts` holds all domain types.
- `src/data/` holds the typed seed files.
  - `names.ts` holds every supplier, vessel and person name. All of them are fictional placeholders. Change names only here.
  - `heroes.ts` holds the seven scripted hero invoices (H1–H7) with their suppliers, contracts, POs and manager cases. Their numbers must match the images in `public/samples/invoices/` exactly, so don't change amounts, dates or references without checking the image. Hero invoices are pinned to the top of the queues by `hero`.
  - `checks.ts` holds the check catalogue (`COMPLETENESS_EXTRAS`, `LATER_DEFAULTS`) and helpers. Completeness covers 10 mandatory header fields (by supplier type) plus duplicate-number and supplier-master checks. `fieldSources` records fields that are not printed on the invoice and where the agents took them from.
  - `engine.ts` is the **Validation engine** (Admin › Validation engine, `/admin/validation-engine`): stage and check on/off, thresholds, and the "If this fails" response per check. `evaluateChecks()` recomputes an invoice's stages from its raw `findings` (seeded overrides with metrics) and the settings; `decide()` picks the highest-priority response; `suggestFor()` builds the suggested action; `targetPlacement()` / `intakePlacement()` decide the queue; `simulatePlacement()` powers the impact preview. **Defaults must reproduce the hero invoices exactly** (PO balance and pattern signals escalate only above USD 10,000). A completeness failure pauses stages 2–4 unless its response is Highlight only (see `deferredChecks`). Generated history is never re-evaluated. `RECEIPT_DOC_TYPE` maps each supplier type to its GRN / service confirmation document.
  - `invoices.ts` builds the hero and background invoices and their receipts from short specs (`buildInvoice`).
  - `history.ts` generates a deterministic Sep–Nov 2026 history (seeded PRNG) so Insights can compare months. Two rules keep it consistent with the heroes: November's overbilling is only H4 + H7 (USD 28,152.00), and Shandong's history averages about USD 9,200 and always arrives in the last week of the month. Paid history (`paidOn`) has left the Payables queue.
  - `audit.ts` generates the audit trail for every seeded invoice (heroes get the complete version: started/finished per stage with documents consulted). Seeded event times are normalised to UTC ISO so trails sort correctly.
  - `agents.ts` names the agents by role (Intake, Completeness, Contract, Matching, Pattern agent), maps statuses to queue names (`queueOf`) and lists hold reasons and escalation quick-fill chips. Open statuses are Needs action, On hold and Escalated (`isOpen`). `incoming.ts` holds the invoices that "Sync now" pulls from each source.
  - `verdicts.ts` has `agentVerdict(inv)`, the one-line and banner text the agents show for an invoice. Hero invoices carry a written `verdict` until a person changes their status.
  - `checkRules.ts` defines the mandatory-field matrix (fields × supplier types) used inside the engine.
  - `clock.ts` holds the app's "today" (`TODAY`, 10 Dec 2026) and `appNow()` for runtime timestamps.
  - `getSeed()` in `index.ts` combines the hero, background and history data and returns a deep clone.
- `src/components/agent/` is the agent visual language: `AgentBanner`, `AgentChip`, `AgentCard`, `AgentLegend` and `IntakeStepper`. Mint (`ta-agent`, `#C4FEE8`) means "produced by an agent" and must not be used anywhere else.
- `src/components/documents/` renders the PO, GRN, contract, addendum, email and draft documents on screen from the data. `DocumentModal` is mounted once in `AppShell`; open a document with `useDocViewer().open({ kind, id })` or `<DocLink>`.
- `src/store/useStore.ts` is the single Zustand store. It is persisted to localStorage under the key `ipw-state-v6`. Bump the key when the seed changes shape.
  - Every action that changes an invoice's status lives in this store, records who cleared or closed it (`clearedBy`, `clearedByName`, `clearedAt`, `closedAt`) and logs an `AuditEvent`.
  - New invoices (manual upload, `syncSource`) run the four checks live, one stage every `STAGE_MS`, and end in the Payables queue or the analyst queue.
  - The flow ends at the Payables queue (`payables_queue`). There is no ERP posting.
  - `applyEngineConfig()` (Save) / `resetEngine()` re-judge every open invoice (Needs action, On hold, Escalated). Only invoices with `placedBy: 'agents'` change queue, and nothing moves to the Payables queue on a settings change, so changes stay reversible. People-placed invoices keep their queue.
  - AP Analyst queues are separate rail pages (`/analyst/queue`, `/analyst/on-hold`, `/analyst/payables`, `/analyst/escalated`) rendered by `pages/analyst/Queue.tsx` with a `status` prop; the invoice back link returns to the page it was opened from.
  - `resetData()` restores the seed data (scripts only).
  - `AuditEvent` has an `actorType` (agent, human, system), an action, detail, comment, documents and queue moves. `patchInvoice` adds a system queue-move event and resets `statusSince` whenever a status changes, so every action records its queue moves. Comments are required for Override, Put on hold, Escalate and manager Reject / Request info.
  - Escalations keep a message thread on the case (`thread`, `priority`); re-escalating reuses the same case.
  - `trail.ts` orders an invoice's trail and computes the summary strip and CSV export. `components/audit/AuditTrail.tsx` renders it.
  - `selectors.ts` holds the derived values: tab counts, PO balance and discount tiers. `insights.ts` holds the pure calculations behind Manager › Insights; months are grouped by invoice date.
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
- Fonts: Poppins Medium for titles, **IBM Plex Sans** for body text, IBM Plex Mono for IDs (the `.id-text` class), and Arial for diagram text. This is an approved deviation from the guide; see its "Approved deviations" section. Never use Inter, Roboto or system-ui as the primary font.
- Type sizes: use only the named rem scale in `tailwind.config.js` (`text-caption` 13, `text-sm` 14, `text-base` 15, `text-md` 17, `text-lg` 26, `text-xl` 30, `text-2xl` 34, `text-display` 48, all at a 16px root). The root font size is fluid (`html` in `index.css`: 15px at 1440 wide, 17px at 1920), so the whole UI scales with the screen. Size layout widths in rem, not px, when they sit next to text (the sidebar is `w-[16.5rem]`). Do not use arbitrary `text-[Npx]`, except in `src/components/documents/Documents.tsx`, which renders printed documents.
- Surfaces: the main canvas is `ta-grey-50` (content capped at 1680px wide), and cards, tables and tiles are white with a `ta-grey-150` border and `shadow-card`. Use `font-semibold` or `font-medium`, not `font-bold`.
- Brand cues stay orange on white: page titles (`PageHeader`) are orange Poppins, the logo (`LOGO_SRC`, a cropped copy of the official SVG) sits on the white sidebar, the app name in the sidebar is orange, and the topbar has a 2px orange top line.
- List pages follow one pattern: `PageHeader`, optional agent banner, `StatStrip` (3–4 inline metrics), `FilterBar` (search, `FilterSelect` / `FilterToggle` pills, "N of M" count), then `DataTable`. In tables use `SupplierCell` (initials avatar), `MoneyCell` (muted currency, tabular figures), `.id-text` for IDs, `width: 'shrink'` on narrow columns so text columns take the spare width, and `EmptyState` for the `empty` prop. These live in `src/components/ui/`.
- Workflow and process diagrams must use the fixed legend: Agent Action `#C4FEE8`, Human-in-the-Loop `#FFF2CC`, Manual `#D3D3D3`, swimlane borders `#683C0C`, orange arrows for agentic flow and black arrows for manual flow.
- Invoice status colours: Extracted/Passed `#05C97F`, Needs review `#FFBE02`, Processing `#F7901D`, Failed `#FE5304`, Pending `#AEAEAF`. Show status as dots or chips, never as full-row colouring.
- Never recreate the Tiger Analytics logo. Use the official asset. If no asset is available, use the placeholder `/assets/tiger-analytics-logo.svg` and tell the user.
- Use the orange arc gradient only once, as decoration (landing page or empty state). Never use it on buttons or text.
- Design screens at 1440×810 or 1920×1080 so that screenshots fit into 16:9 Tiger decks.
