# 🧹 DataFix — Smart Data Cleaner & Report Generator

Upload a messy sales spreadsheet (Excel or CSV) and get back a **clean dataset, a
data-quality report, visual charts, and a plain-English summary** — in seconds, with
no coding required. Built for small business owners who don't want to fight with Excel.

**The whole cleaning pipeline runs in the browser** — your file is never uploaded to a
server. Only an optional AI-enhanced summary sends a small statistics snapshot (never
your raw data) to a serverless function.

---

## What it does

1. **Upload** a messy Excel/CSV file (or try the built-in sample data).
2. **Preview** the raw data with automatic column matching (e.g. `bill_date` → `Date`).
3. **Detect** data-quality issues: missing values, duplicate rows, inconsistent
   formatting, mixed/ambiguous date formats, currency-formatted numbers, and wrong
   data types.
4. **Clean & standardize**: dedupe, fix casing/spelling, strip currency text, parse
   dates, impute missing values, and run an "Amount = Quantity × Unit Price" trust check.
5. **Before/after preview** so you can see exactly what changed.
6. **Data-quality summary** with key business metrics and charts.
7. **Download** the cleaned data as **CSV or Excel**.
8. **Download** a one-page **PDF report**.

---

## Tech stack & architecture

| Layer | Technology |
|---|---|
| Frontend | React 18 + Vite (static single-page app) |
| Cleaning / stats logic | Plain JavaScript, runs **entirely client-side** |
| Spreadsheet parsing & export | [SheetJS (`xlsx`)](https://sheetjs.com) |
| PDF export | [`jspdf`](https://github.com/parallax/jsPDF) + `jspdf-autotable` |
| Charts | Lightweight custom CSS bar charts (no chart library) |
| Optional AI summary | Netlify Function (Node) → Groq API |

### Why this architecture

The original tool was a **Streamlit** app (Python). Streamlit needs a persistent Python
server, which Netlify does not host. Rather than pay for a server, the data-cleaning
logic — which is mostly string, regex, and aggregation work — was ported to JavaScript
so it runs directly in the visitor's browser. This makes the app:

- **Free to host** as a static site,
- **Instant** (no server round-trip to clean a file),
- **Private** (files never leave the browser).

The **only** part that needs a server is the optional AI-enhanced summary, because it
requires a secret API key that must never ship in browser code. That single piece runs
as a Netlify Function.

```
Browser (static React app)
 ├─ Parse file (SheetJS)            ─┐
 ├─ Detect issues                    │  all client-side,
 ├─ Clean + standardize              │  file never uploaded
 ├─ Compute stats + charts           │
 ├─ Rule-based summary (instant)     │
 ├─ Export CSV / XLSX / PDF         ─┘
 └─ (optional) POST stats-only ──►  Netlify Function ──►  Groq API
                                    (holds GROQ_API_KEY server-side)
```

If the AI summary is unavailable for any reason (no key configured, network error), the
app silently keeps showing the built-in rule-based summary — it never breaks.

---

## Project structure

```
datafix-web/
├── index.html
├── package.json
├── vite.config.js
├── netlify.toml                 # Netlify build + redirect config
├── .env.example                 # documents env vars (no real secrets)
├── .gitignore
├── public/
│   └── sample-sales-data.xlsx   # built-in demo dataset
├── netlify/
│   └── functions/
│       └── generate-summary.js  # optional AI summary (server-side key)
└── src/
    ├── main.jsx
    ├── App.jsx                  # orchestrates the whole flow
    ├── index.css                # ledger/khata theme
    ├── components/              # UI components
    └── lib/                     # ported cleaning + report logic
        ├── columnMapping.js
        ├── textCleaners.js
        ├── dateParsing.js
        ├── detectIssues.js
        ├── cleanSalesData.js
        ├── reportStats.js
        ├── smartSummary.js
        ├── pdfReport.js
        ├── fileIO.js
        └── aiSummary.js
```

---

## Run locally

Requires **Node.js 18+**.

```bash
# 1. Install dependencies
npm install

# 2. Start the dev server
npm run dev
```

Open the URL Vite prints (usually `http://localhost:5173`).

> The AI-enhanced summary needs the Netlify Function, which doesn't run under plain
> `npm run dev`. To test it locally, use the Netlify CLI:
> ```bash
> npm install -g netlify-cli
> netlify dev
> ```
> and set a key in a local `.env` file (copy `.env.example`). Everything **except** the
> AI summary works fine under plain `npm run dev`.

### Build for production

```bash
npm run build      # outputs to dist/
npm run preview    # preview the production build locally
```

---

## Deploy to GitHub + Netlify

### Step 1 — Push to GitHub

```bash
git init
git add .
git commit -m "DataFix web app"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/datafix-web.git
git push -u origin main
```

> The `.gitignore` already excludes `node_modules/`, `dist/`, and any `.env` file, so no
> secrets or bulky folders get committed.

### Step 2 — Connect to Netlify

1. Sign in at [app.netlify.com](https://app.netlify.com).
2. **Add new site → Import an existing project → GitHub**, and pick your repo.
3. Netlify reads `netlify.toml` automatically, so the settings should pre-fill:
   - **Build command:** `npm run build`
   - **Publish directory:** `dist`
   - **Functions directory:** `netlify/functions`
4. Click **Deploy**. Your site goes live at a `*.netlify.app` URL.

### Step 3 — (Optional) Enable the AI summary

The app is fully functional without this. To turn on AI-enhanced summaries:

1. Get a free API key at [console.groq.com/keys](https://console.groq.com/keys).
2. In Netlify: **Site settings → Environment variables → Add a variable**.
   - **Key:** `GROQ_API_KEY`
   - **Value:** your key
3. **Trigger a redeploy** (Deploys → Trigger deploy → Deploy site) so the function
   picks up the new variable.

> **Security:** the key lives only in Netlify's environment and is read server-side by
> the function. It is never sent to the browser and never committed to the repo.

---

## Security notes

- No API keys, passwords, or tokens are stored in this repository.
- `.env` files are git-ignored; only `.env.example` (with a placeholder) is committed.
- The optional AI function receives **only aggregated statistics** (totals, top product,
  etc.), never the uploaded file or any row-level customer data.

---

## Credits

Built by **Ayushi Sinha** — automations & data tools for small businesses.
[LinkedIn](https://www.linkedin.com/in/ayushi-sinha-485548275/) ·
[GitHub](https://github.com/CodingCrew04)
