export default function Header() {
  return (
    <>
      <div className="app-header">
        <div className="app-header-title">🧹 DataFix</div>
        <span className="ai-badge">✨ AI-Enhanced</span>
      </div>
      <div className="app-header-subtitle">Smart Data Cleaner &amp; Report Generator</div>
      <p className="app-lede">
        Upload your messy sales data (Excel or CSV) — missing values, duplicate rows,
        inconsistent formats, typos — and get back a <strong>clean dataset, a data-quality
        report, and a plain-English summary</strong>, in seconds.
      </p>
      <div className="privacy-note">
        🔒&nbsp; Your file is cleaned entirely in your browser — it is never uploaded to a
        server. Only the optional AI-enhanced summary sends a short statistics snapshot
        (never your raw file) to generate a sentence or two of extra polish.
      </div>
    </>
  );
}
