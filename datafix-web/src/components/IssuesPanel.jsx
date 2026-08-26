export default function IssuesPanel({ issues }) {
  return (
    <div className="card">
      <div className="step-header">
        <span className="step-badge">🔍</span>
        <span className="step-title">Detected Data Quality Issues</span>
      </div>

      {issues.length === 0 ? (
        <p className="no-issues">✓ No obvious data quality issues detected in this file.</p>
      ) : (
        <ul className="issue-list">
          {issues.map((issue, i) => (
            <li className="issue-item" key={i}>
              <span className="issue-icon">{issue.icon}</span>
              <span className="issue-text">
                <strong>{issue.title}</strong>
                <span>{issue.detail}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
