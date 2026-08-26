function rupees(n) {
  return `₹${Math.round(n ?? 0).toLocaleString("en-US")}`;
}

export default function BusinessSummaryCards({ stats }) {
  return (
    <div className="card">
      <div className="step-header">
        <span className="step-badge">📈</span>
        <span className="step-title">Business Summary</span>
      </div>

      <div className="metric-grid">
        <div className="metric">
          <div className="metric-label">Total Sales</div>
          <div className="metric-value">{rupees(stats.totalSales)}</div>
        </div>
        <div className="metric">
          <div className="metric-label">Total Orders</div>
          <div className="metric-value">{stats.totalOrders}</div>
        </div>
        <div className="metric">
          <div className="metric-label">Avg Order Value</div>
          <div className="metric-value">{rupees(stats.avgOrderValue)}</div>
        </div>
        {stats.dateRange && (
          <div className="metric">
            <div className="metric-label">Date Range</div>
            <div className="metric-value small">
              {stats.dateRange[0]} – {stats.dateRange[1]}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
