export default function SmartSummaryCard({ summary, aiEnhanced, aiLoading }) {
  return (
    <div className="card">
      <div className="step-header">
        <span className="step-badge">💬</span>
        <span className="step-title">Smart Summary</span>
        {aiEnhanced && <span className="ai-badge">✨ AI-Enhanced</span>}
      </div>
      <div className="alert alert-success" style={{ marginBottom: 0 }}>
        {aiLoading && <span className="spinner" aria-hidden="true" />}
        {summary}
      </div>
    </div>
  );
}
