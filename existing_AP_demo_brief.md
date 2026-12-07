# Existing Demo Brief: "Enterprise AP IQ"

> Context for a new build. This describes the **existing** AP invoice-validation demo, reconstructed from screenshots (existing_AP_demo.pdf). Use it to know what has been built already. Do not rebuild it unless asked.

---

## 1. What it is

**Enterprise AP IQ** is described in the app as a *"next-gen multi-agentic supply chain invoice validation platform"*.

- **Main idea:** AI agents take in invoices from several channels, run a **3-way match** (PO ↔ Goods Receipt ↔ Invoice), and clear most of them with no human touch (**80% touchless, 98 of 123**). Humans only handle exceptions.
- **Persona-based:** a launcher leads to separate role workspaces.
- **Demo data:** 123 invoices from suppliers such as Summit Frac Sand Co., Accenture Consulting, Capgemini Solutions, Global Logistics, Bayes Enterprises, Lilly Enterprises, Astra Industries, Jupiter & Jupiter, Starlight S.A. There is a "Reset all to seed data" link.
- **Tech hints seen on screen:** invoice PDF/image extraction uses **Gemini vision** and returns structured JSON. The user confirms before commit (nothing is written automatically). Posting target is **SAP ERP**.

---

## 2. App structure

```
Landing: "Enterprise AP IQ"  (3 persona cards)
├── AP Manager    → "Enter Management Suite"
│   ├── Manager Dashboard
│   │   ├── KPI strip: Touchless Rate 80% · Open Exceptions 25 · Value at Risk $670,171 · Late Suppliers 13
│   │   └── Tabs
│   │       ├── AP Manager Exceptions (25)
│   │       ├── Risk & Fraud (7)
│   │       ├── Working Capital
│   │       └── System Tuning
│   │   └── drill-down → 3-Way Reconciliation detail
│   └── SOX Evidence
├── AP Associate  → "Enter Processing Suite"
│   ├── Invoice Ingestion & Digitalization
│   │   └── Manual Ingestion (sub-page)
│   ├── Invoice Queue  (Processed / Review Required / Auto Extraction)
│   │   └── drill-down → 3-Way Reconciliation detail
│   └── Workflow Overview
└── AP Insights   → "Enter Insights Hub"  (P2P dashboards, AI trend analysis, cash-flow simulations; NOT shown in screenshots)
```

**Shared shell (every page):** dark left sidebar (persona name plus nav, then Settings / Help Center / Logout at the bottom), a top bar with global search ("Search invoices, partners, or events…"), an **ASK AI** button, notifications, and the user chip (Alex Johnson, with the role label).

---

## 3. End-to-end process flow (as shown in "Workflow Overview")

```
[1] Invoice Ingestion & Digitization      Owner: AP Associate     (Step 1: Ingestion)
     Email · EDI · Portal · OCR → header + line-item extraction
            │
            ▼
[2] AI-Powered 3-Way Matching            Owner: Agent 1 (AI)     (Step 2: AI Validation)
     PO vs GR vs Invoice → price / quantity / tax variances
            │
            ▼
[3] Exception Management                 Owner: AP Associate     (Step 3: Human Review)
     Flagged discrepancies, price disputes, missing docs → human-in-the-loop approval
     (high-value / risky items escalate to the AP Manager)
            │
            ▼
[4] ERP Posting & Payment                Owner: Agent 2 (AI)     (Step 4: Settlement)
     Sync to SAP → posting + payment scheduling on negotiated terms
            │
            ▼
     Workflow Complete  (footer badges: SOC2 Type II · GDPR · SOX Compliant)
```

---

## 4. User journeys

### A. AP Associate: "process today's invoices"
1. **Invoice Ingestion & Digitalization:** 3 live channel tiles (Group Email Inbox, Supplier Portal, EDI/External Sources) with counts and a "last refreshed" time. Below them is the chart **"Invoices Received Today · by Source"** (cumulative or per-hour view; EDI / Email / Portal).
2. **Manual Ingestion:** two tabs.
   - *Upload PDFs (AI extract):* drag and drop PDF/PNG/JPG, several files at once. Gemini extracts the invoice number, vendor, PO reference, line, amount, quantity and date. The user confirms, then commits.
   - *Bulk CSV:* for an ERP extract.
3. **Invoice Queue:** a header shows "98 of 123 cleared touchless (80%)".
   - **Processed (98):** table with Invoice No, Supplier, PO Number, Source badge (Portal/EDI/Email), 3-way match chips (✓PO ✓GR ✓INV), Confidence bar (colour-coded), Amount, Received, and a **Review** button. The user can search and filter by source.
   - **Review Required (25):** the exception list.
   - **Auto Extraction:** pick a connector (Supplier Portal Sync, Connect to Supplier Inbox, EDI Sync). The right pane shows an invoice preview form (supplier, document type, amount, date, PO, short description), then **Submit for Validation**.
4. **Review → 3-Way Reconciliation detail** (see §5).
5. **Workflow Overview:** the 4-step agent pipeline described above.

### B. AP Manager: "oversee exceptions, risk and performance"
The header says *"No clerical queues — those sit with the AP Associate."*
1. **AP Manager Exceptions:** filter chips: All 25 · Fraud/Anomaly 7 · Duplicate Invoice 2 · Low Match Confidence 11 · Associate Edit Pending Approval · Escalated by Associate · New Type/Injection Difficulty 5. There is also a "Show decided" toggle.
   - Each card shows a category tag, invoice ID, a plain-English headline and reason (e.g. *"$114,000 exceeds the $50,000 review ceiling"*, *"2 vendors share bank account DE44…"*, *"55% match confidence: billed 247, received 166"*), the amount and the vendor.
   - **Expand a card** to see Engine result (e.g. Clean 3-way match), Confidence, PO/GR, Raised by (AI Agent), and a decision-note field. Actions: **Open detail · Approve · Reject · Block vendor**.
2. **Risk & Fraud:** banner "AI-detected risk signals" (duplicate bank accounts, abnormally large invoices, near-identical invoice numbers). Blocking a vendor sets it to *blocked* in the vendor master, which stops all its future invoices at the match stage.
3. **Working Capital:** modelled benefit cards: Early-pay discounts, Virtual card rebates ($11,110), Supplier financing ($3,753). Each shows invoices in scope and addressable spend.
4. **System Tuning:** touchless-rate trend chart plus **live business-rule sliders**. Every queue and KPI re-evaluates as the sliders move:
   - Manager approval threshold ($10,000) · Price tolerance override (PO default) · Price variance floor ($500) · Quantity tolerance (0) · Low-confidence threshold (75) · Abnormal amount threshold ($50,000). There is a Reset Defaults button.
5. **SOX Evidence** (tag: "404(b) Control Surface"): filters by date range and actor. KPIs: Audit Entries, Invoices Touched, **SoD Findings** (the same actor approving and raising on one invoice), AI-Assist Acceptance. Also a Segregation-of-Duties conflict table, Actions by Actor, Top Actions (Request credit note, Accept short qty, Pay anyway as manager override), a Full Audit Trail, and **Export evidence pack (.csv)**.

---

## 5. Key shared screen: 3-Way Reconciliation detail

Three columns side by side:

| Purchase Order | Goods Receipts / Service Acceptance | Vendor Invoice |
|---|---|---|
| PO line (item, SKU, ordered qty, unit price, tolerance, PO date, line total) and vendor card (code, tax ID, terms, status) | Total received vs ordered (% complete) with posting list (GR no., date, plant). For **services POs** this becomes *Service Acceptance*: no goods receipt, matched on PO terms | Billed qty, price, invoice date, terms, total due, plus a **"Matched by the Agent"** checklist (Vendor ✓, PO ref ✓, Unit price ✓, Qty received vs billed ✓) and a verdict line (e.g. "cleared at 95% confidence, queued for ERP posting") |

Header: status pills (Touchless · Verify only / Clean 3-way match / Paid, was N days late), invoice meta, Total Invoice vs PO Value. When the invoice has been decided, a footer shows "This invoice is approved, see audit history".

---

## 6. Design language (for consistency)

- Enterprise SaaS look: **dark navy sidebar**, light grey-white content area, white rounded cards with soft borders.
- Small uppercase letter-spaced labels with large bold numbers (KPI tiles).
- Coloured category pills (red for fraud/low confidence, green for clean/matched, amber for warnings), confidence progress bars, source badges.
- Each persona page has a big title and a one-line subtitle. Tabs carry count badges. Rows expand in place.
- Copy is plain and explains the reason ("why this was flagged") instead of showing raw codes.

---

## 7. Gaps and notes seen in the screenshots

- The AP Insights hub is on the landing page but is not shown.
- Some charts render empty in the screenshots (touchless trend, invoices by source).
- AI-Assist Acceptance KPI shows "no AI suggestions yet; wire in next phase".
- The extraction step is a single Gemini-vision call with user confirmation. There is no visible field-level confidence, bounding-box overlay or document-type handling. This is the likely area where a new **invoice extraction** demo goes deeper.
