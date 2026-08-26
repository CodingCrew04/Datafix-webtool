import { useState } from "react";
import Header from "./components/Header";
import HowItWorks, { REQUIRED_COLUMNS, RECOMMENDED_COLUMNS } from "./components/HowItWorks";
import FileUploader from "./components/FileUploader";
import DataTable from "./components/DataTable";
import IssuesPanel from "./components/IssuesPanel";
import BeforeAfterPreview from "./components/BeforeAfterPreview";
import CleaningStatsCards from "./components/CleaningStatsCards";
import BusinessSummaryCards from "./components/BusinessSummaryCards";
import ChartsSection from "./components/ChartsSection";
import SmartSummaryCard from "./components/SmartSummaryCard";
import DownloadBar from "./components/DownloadBar";
import Footer from "./components/Footer";

import { parseUploadedFile, loadSampleData, exportCleanedCsv, exportCleanedXlsx } from "./lib/fileIO";
import { buildColumnRenameMap, applyColumnRename, cleanSalesData } from "./lib/cleanSalesData";
import { detectDataQualityIssues } from "./lib/detectIssues";
import { generateSummaryStats } from "./lib/reportStats";
import { generateRuleBasedSummary } from "./lib/smartSummary";
import { buildPdfReport } from "./lib/pdfReport";
import { fetchAiEnhancedSummary } from "./lib/aiSummary";
import { downloadBlob } from "./lib/fileIO";

export default function App() {
  const [rawColumns, setRawColumns] = useState(null);
  const [rawRows, setRawRows] = useState(null);
  const [renamedNote, setRenamedNote] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const [issues, setIssues] = useState(null);

  const [cleaning, setCleaning] = useState(false);
  const [cleaned, setCleaned] = useState(null); // { rows, columns, stats }
  const [summaryStats, setSummaryStats] = useState(null);
  const [smartSummary, setSmartSummary] = useState("");
  const [aiEnhanced, setAiEnhanced] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);

  function resetDownstream() {
    setCleaned(null);
    setSummaryStats(null);
    setSmartSummary("");
    setAiEnhanced(false);
  }

  function ingest(headers, rows) {
    setLoadError(null);
    resetDownstream();

    if (!rows || rows.length === 0) {
      setLoadError("The uploaded file appears to be empty. Please check the file and try again.");
      setRawColumns(null);
      setRawRows(null);
      return;
    }

    const renameMap = buildColumnRenameMap(headers);
    const mappedRows = applyColumnRename(rows, renameMap);
    const mappedColumns = headers.map((h) => renameMap[h] ?? h);

    const renamed = Object.entries(renameMap).filter(([o, n]) => o !== n);
    setRenamedNote(renamed.length ? renamed.map(([o, n]) => `'${o}' → '${n}'`).join(", ") : null);

    const missingRequired = REQUIRED_COLUMNS.filter((c) => !mappedColumns.includes(c));
    if (missingRequired.length) {
      setLoadError(
        `Your file is missing required column(s): ${missingRequired.join(", ")}. Please rename your columns to include these and re-upload.`
      );
      setRawColumns(mappedColumns);
      setRawRows(mappedRows);
      setIssues(null);
      return;
    }

    setRawColumns(mappedColumns);
    setRawRows(mappedRows);
    setIssues(detectDataQualityIssues(mappedRows, mappedColumns));
  }

  async function handleFileSelected(file) {
    try {
      const { headers, rows } = await parseUploadedFile(file);
      ingest(headers, rows);
    } catch {
      setLoadError("Couldn't read this file. Please make sure it's a valid Excel (.xlsx) or CSV file and try again.");
    }
  }

  async function handleUseSample() {
    try {
      const { headers, rows } = await loadSampleData();
      ingest(headers, rows);
    } catch {
      setLoadError("Couldn't load the sample data right now. Please try uploading your own file instead.");
    }
  }

  async function handleClean() {
    setCleaning(true);
    // Let the UI paint the loading state before the (fast) synchronous work runs.
    await new Promise((r) => setTimeout(r, 30));

    try {
      const { cleanedRows, columns, stats } = cleanSalesData(rawRows);
      setCleaned({ rows: cleanedRows, columns, stats });

      const stats2 = generateSummaryStats(cleanedRows, columns);
      setSummaryStats(stats2);

      const ruleBased = generateRuleBasedSummary(stats2);
      setSmartSummary(ruleBased);

      setAiLoading(true);
      fetchAiEnhancedSummary(stats2)
        .then((aiText) => {
          if (aiText) {
            setSmartSummary(aiText);
            setAiEnhanced(true);
          }
        })
        .finally(() => setAiLoading(false));
    } finally {
      setCleaning(false);
    }
  }

  const missingRecommended = rawColumns ? RECOMMENDED_COLUMNS.filter((c) => !rawColumns.includes(c)) : [];

  return (
    <div className="app-shell">
      <div className="top-thread" style={{ marginLeft: "-1.5rem", width: "calc(100% + 3rem)" }} />
      <Header />
      <HowItWorks />
      <hr />

      <FileUploader onFileSelected={handleFileSelected} onUseSample={handleUseSample} busy={cleaning} />

      {loadError && <div className="alert alert-error">{loadError}</div>}

      {rawRows && !loadError && (
        <>
          {missingRecommended.length > 0 && (
            <div className="alert alert-warning">
              Note: your file doesn't have these optional columns — {missingRecommended.join(", ")}. The
              report will still work, but some charts/insights may be limited.
            </div>
          )}

          <div className="card">
            <div className="step-header">
              <span className="step-badge">1</span>
              <span className="step-title">Raw Data Preview</span>
            </div>
            {renamedNote && <p className="table-caption">🔄 Auto-matched columns: {renamedNote}</p>}
            <DataTable columns={rawColumns} rows={rawRows} />
          </div>

          {issues && <IssuesPanel issues={issues} />}

          <div className="card" style={{ textAlign: "center" }}>
            <button className="btn btn-primary" onClick={handleClean} disabled={cleaning}>
              {cleaning ? "Cleaning…" : "🧹 Clean Data & Generate Report"}
            </button>
          </div>
        </>
      )}

      {cleaned && summaryStats && (
        <>
          <div className="ledger-stamp">✓ Verified Clean</div>

          <CleaningStatsCards stats={cleaned.stats} />

          <BeforeAfterPreview
            rawRows={rawRows}
            rawColumns={rawColumns}
            cleanedRows={cleaned.rows}
            cleanedColumns={cleaned.columns}
          />

          <BusinessSummaryCards stats={summaryStats} />

          <ChartsSection stats={summaryStats} columns={cleaned.columns} />

          <SmartSummaryCard summary={smartSummary} aiEnhanced={aiEnhanced} aiLoading={aiLoading} />

          <DownloadBar
            onDownloadCsv={() => exportCleanedCsv(cleaned.rows, cleaned.columns)}
            onDownloadXlsx={() => exportCleanedXlsx(cleaned.rows, cleaned.columns)}
            onDownloadPdf={async () => {
              const blob = await buildPdfReport(summaryStats, smartSummary, cleaned.stats);
              downloadBlob(blob, "business_report.pdf");
            }}
          />
        </>
      )}

      {!rawRows && (
        <div className="card empty-state">
          <div style={{ fontSize: "2rem", marginBottom: "0.5rem" }}>📋</div>
          <div style={{ fontFamily: "Fraunces, serif", fontSize: "1.2rem", color: "var(--text-primary)", marginBottom: "0.4rem" }}>
            No data loaded yet
          </div>
          <div>Upload your sales file above, or try the sample demo data to see a full report in seconds.</div>
        </div>
      )}

      <Footer />
    </div>
  );
}
