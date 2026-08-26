export default function CleaningStatsCards({ stats }) {
  return (
    <div className="card">
      <div className="step-header">
        <span className="step-badge">✓</span>
        <span className="step-title">What Was Cleaned</span>
      </div>

      <div className="metric-grid">
        <div className="metric">
          <div className="metric-label">Duplicate rows removed</div>
          <div className="metric-value">{stats.duplicatesRemoved}</div>
        </div>
        <div className="metric">
          <div className="metric-label">Missing values fixed</div>
          <div className="metric-value">{stats.missingValuesFixed}</div>
        </div>
        <div className="metric">
          <div className="metric-label">Amount mismatches found</div>
          <div className="metric-value">{stats.amountMismatchesFound ?? 0}</div>
        </div>
        <div className="metric">
          <div className="metric-label">Unparsable dates dropped</div>
          <div className="metric-value">{stats.unparsedDatesDropped ?? 0}</div>
        </div>
      </div>

      {stats.ambiguousDatesAssumed > 0 && (
        <div className="alert alert-info" style={{ marginTop: "1.1rem", marginBottom: 0 }}>
          📅 {stats.ambiguousDatesAssumed} date(s) had an ambiguous day/month order (e.g.
          03/04/2026). Based on the rest of the file, these were read as{" "}
          <strong>{stats.dateFormatAssumed}</strong> — double-check this matches your data if
          a date looks off.
        </div>
      )}
    </div>
  );
}
