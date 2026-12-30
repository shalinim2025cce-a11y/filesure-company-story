# FileSure — Company Story Dashboard

> **Company Story – Understand a Company's Journey**  
> Built for the **FileSure AI Builder Internship Assessment**. Transforms raw Indian company filing records (`public/filings.json`) into an executive-ready, transparent corporate intelligence dashboard that a business owner, CA, lawyer, or investor can understand in under one minute.

---

## 1. Key Highlights

- **Single Source of Truth:** Reads directly from the assessment dataset (`public/filings.json`) with zero fabricated company metadata or invented financial figures. Missing fields (`CIN`, `Company status`, `Registered office`) are honestly displayed as **Not available**.
- **Non-Destructive Normalization:** Every original filing record is preserved verbatim and inspectable as raw JSON in the **Filing Explorer**. Duplicate copies and superseded filings are flagged—never silently deleted.
- **Transparent Unit Standardization:** Mixed monetary units (`rupees`, `lakhs`, `crores`) are converted to a common unit (**₹ Lakhs**) before comparison or charting. Original reported values and units remain visible in tooltips, tables, and the Filing Explorer.
- **Honest Gap Handling:** Missing financial years (such as `FY 2020-21`) remain explicit `null` gaps. Charts never zero-fill or interpolate lines across missing years (`connectNulls={false}`).
- **Critical Data Quality Audit:** Automatically distinguishes genuine operational volatility (e.g., rapid early-stage scaling or pandemic losses) from likely clerical/structural anomalies (e.g., suspected crores-vs-lakhs unit mislabeling in `S1239`, chronological loan repayment conflict between `S1190` and `S1102`).
- **Rule-Based Executive Summary:** Generated deterministically in JavaScript directly from normalized filing records—no external LLM API or simulated AI output is used.
- **Interactive What-If Unit Preview:** For suspected unit mislabeling (`S1239`, FY `2023-24`), literal reported values stay the default source of truth, with an opt-in **“Preview as Crores”** toggle on the Financials page for transparent side-by-side verification.

---

## 2. Dataset Findings Summary (`public/filings.json`)

The assessment dataset contains **19 raw filing records** for **Tarangini Packaging Private Limited** (top-level note: *"This company and every figure are made up."*).

| Finding | Severity | Affected Records / FY | How the Dashboard Handles It |
| --- | --- | --- | --- |
| **Suspected unit mislabeling** (`lakhs` instead of `crores`) | Critical | `S1239` (FY `2023-24`) | Kept literal (`₹8.91 L` rev / `₹0.77 L` profit) by default; flagged prominently; optional *Preview as Crores* toggle (`₹891.00 L` / `₹77.00 L`) provided on Financials page. |
| **Chronological conflict: loan repaid before registered** | High | `S1190` (`2019-06-30`) vs `S1102` (`2020-01-20`) | Both records preserved with original dates; flagged on Timeline, Data Quality, and Filing Explorer (ID `S1190 > S1102` suggests mistyped repayment year). |
| **Missing financial year** | High | FY `2020-21` | Explicit `null` gap in charts and tables, gap marker on Timeline, YoY calculation skips across the gap. |
| **Duplicate filing with mixed date formats** | Medium | `S1081` (`29/10/2019` vs `2019-10-29`) | Canonical ISO copy used once in analytics; both original records preserved and flagged in Filing Explorer. |
| **Mixed monetary units** | Medium | `rupees` (`S1014`), `lakhs`, `crores` (`S1204`) | Normalized into ₹ Lakhs (`rupees ÷ 100,000`, `crores × 100`) prior to charting or YoY growth. |
| **Extreme reported YoY distortion** | Medium | `S1266` (FY `2024-25`: `+12,521.8%`) | Flagged as downstream distortion from FY `2023-24` unit label; chart visually caps extreme bar at `+500%` for readability while tooltip shows exact reported percentage. |
| **Profit-to-loss swing** | Medium | `S1129` (FY `2019-20`) | Flagged as unusual business movement requiring review—not labeled an automatic error. |
| **Revised financial filing** | Info | `S1171` supersedes `S1166` (FY `2021-22`) | Latest revised filing drives KPIs and charts; original filing preserved with *Superseded* badge and delta noted (`+₹10.00 L` rev, `-₹1.70 L` profit). |
| **Partial first year / rapid scaling** | Low | `S1042` (FY `2017-18`: `+423.9%`) | Contextualized with mid-year incorporation (`11 Jul 2016`), not misclassified as an error. |
| **Missing annual returns & master metadata** | Low / Info | Annual returns missing for 6 FYs; CIN/status/office absent | Shareholder count labeled with its exact FY; missing corporate fields displayed as *Not available*. |

---

## 3. Architecture & Folder Structure

Data loading, normalization, financial math, anomaly detection, timeline building, and narrative generation are completely decoupled from React UI components.

```text
filesure-company-story/
├── public/
│   └── filings.json                # Official downloaded assessment dataset
├── ai-chats/
│   └── README.md                   # Reserved for genuine AI conversation exports
├── src/
│   ├── components/
│   │   ├── Sidebar.jsx             # Desktop sidebar + responsive mobile drawer
│   │   ├── Header.jsx              # Contextual header with alert shortcut
│   │   ├── KPICard.jsx             # Reusable KPI tile with Reported/Derived badge
│   │   ├── RevenueChart.jsx        # Recharts bar chart with unit & anomaly coding
│   │   ├── ProfitChart.jsx         # Recharts profit/loss chart supporting negatives
│   │   ├── ComparisonChart.jsx     # Composed revenue vs profit chart (connectNulls=false)
│   │   ├── GrowthChart.jsx         # YoY revenue growth chart with distortion scale guard
│   │   ├── CompanyTimeline.jsx     # Chronological journey + explicit FY gap markers
│   │   ├── RiskCard.jsx            # Structured evidence + handling card for each finding
│   │   ├── FilingTable.jsx         # Expandable table showing normalized & raw JSON
│   │   └── ExecutiveSummary.jsx    # Deterministic rule-based company narrative
│   ├── pages/
│   │   ├── Dashboard.jsx           # Module 1: Overview, KPIs, core charts, summary
│   │   ├── Financials.jsx          # Module 2: All 4 charts, What-if toggle, audit table
│   │   ├── Timeline.jsx            # Module 3: Category filterable & sortable timeline
│   │   ├── DataQuality.jsx         # Module 4: Findings, severity filters & rulebook
│   │   └── Filings.jsx             # Module 5: Search, filter, sort & raw JSON explorer
│   ├── utils/
│   │   ├── dataLoader.js           # Safe fetch + JSON schema validation
│   │   ├── dataNormalizer.js       # Date parsing, unit normalization, dedupe, revisions
│   │   ├── financialCalculations.js# Continuous FY series, margins, YoY, CAGR, what-if
│   │   ├── anomalyDetector.js      # Automated 8-category audit + methodology table
│   │   ├── timelineBuilder.js      # Chronological events + gap marker generation
│   │   ├── summaryGenerator.js     # Transparent JS rule-based executive summary
│   │   └── formatters.js           # Indian numbering, currency, percentage & date utils
│   ├── App.jsx                     # App shell, navigation & loading/error/empty states
│   ├── App.css                     # Clean corporate fintech design system
│   └── main.jsx                    # React entry point
├── index.html
├── package.json
├── vercel.json                     # SPA rewrite compatibility for Vercel
└── vite.config.js
```

---

## 4. Data-Cleaning Rules & Financial Methodology

### Date Normalization (`src/utils/dataNormalizer.js`)
- Supports `YYYY-MM-DD` (ISO), `DD/MM/YYYY`, and `DD-MM-YYYY` with strict calendar date validation (avoids UTC timezone off-by-one shifts).
- Original raw strings are preserved in `filedRaw` and flagged when non-standard.

### Monetary Unit Normalization (`UNIT_TO_LAKHS`)
All `Accounts` filings are converted to **₹ Lakhs**:
- `rupees` / `inr` → `amount ÷ 100,000`
- `lakhs` / `lakh` → `amount × 1`
- `crores` / `crore` → `amount × 100`

### Duplicate & Revision Resolution
1. **Duplicates:** Semantic signature is computed across `id`, `form`, canonical ISO `filedDate`, `financialYear`, `unit`, and numeric fields. When duplicates exist (e.g., `S1081`), the ISO-formatted record is marked canonical for analytics; all duplicates remain visible in Filing Explorer.
2. **Revisions:** When multiple unique `Accounts` filings share a financial year (e.g., `S1166` and `S1171` for FY `2021-22`), explicitly marked revised filings (`Revised`, `Amended`, `Restated`) or the latest filing date wins. Original records remain marked `isSuperseded: true` and linked to the replacement filing ID.

### Financial Calculations (`src/utils/financialCalculations.js`)
- **Net Profit Margin (Derived):** `(Profit ÷ Revenue) × 100`
- **YoY Revenue Growth (Derived):** `((Revₜ − Revₜ₋₁) ÷ |Revₜ₋₁|) × 100`, computed **only** when the immediately preceding financial year exists (never jumping across missing years).
- **CAGR (Derived):** `((Rev_latest ÷ Rev_first)^(1 ÷ years) − 1) × 100` across the active reporting span.
- **Suspected Unit Mislabeling Rule:** Flags any `lakhs` filing whose revenue is `< 10%` of both adjacent reported years while `100×` its value fits within `0.5×–3×` of the prior year and `0.33×–2×` of the next year.

---

## 5. Run Locally

```bash
# 1. Install dependencies
npm install

# 2. Start development server
npm run dev

# 3. Build for production
npm run build

# 4. Preview production build locally
npm run preview
```

---

## 6. Deploy to Vercel

1. Push this repository to a **public GitHub repository** (after adding your genuine AI conversation exports to `ai-chats/`).
2. Log in to [Vercel](https://vercel.com) and click **Add New → Project**.
3. Import your GitHub repository.
4. Confirm settings (auto-detected by Vercel):
   - **Framework Preset:** `Vite`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
5. Click **Deploy**. The included `vercel.json` handles SPA routing cleanly.

---

## 7. Known Limitations & Honest Notes

- **Dataset Scope:** Built as a frontend-only client application reading `public/filings.json` (no backend, database, or live MCA scraping).
- **Master Metadata:** `CIN`, `Company status`, and `Registered office` are absent in the source JSON and therefore displayed as *Not available*.
- **Unit Mismatch Confirmation:** The app detects `S1239` (FY `2023-24`) as a *suspected* crores-vs-lakhs error but cannot confirm the true unit without checking the original signed MCA AOC-4 PDF.
- **AI Exports:** No fabricated AI chat logs are included. Export genuine development conversations into `ai-chats/` before submitting.
