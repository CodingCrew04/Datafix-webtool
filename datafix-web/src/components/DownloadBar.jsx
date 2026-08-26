export default function DownloadBar({ onDownloadCsv, onDownloadXlsx, onDownloadPdf }) {
  return (
    <div className="card">
      <div className="step-header">
        <span className="step-badge">⬇️</span>
        <span className="step-title">Download</span>
      </div>
      <div className="btn-row">
        <button className="btn btn-outline" onClick={onDownloadCsv}>
          ⬇️ Cleaned CSV
        </button>
        <button className="btn btn-outline" onClick={onDownloadXlsx}>
          ⬇️ Cleaned Excel File
        </button>
        <button className="btn btn-outline" onClick={onDownloadPdf}>
          📄 PDF Report
        </button>
      </div>
    </div>
  );
}
