function rupees(n) {
  return `₹${Math.round(n).toLocaleString("en-US")}`;
}

export default function SimpleBarChart({ title, data, formatLabel }) {
  const entries = Object.entries(data ?? {});
  if (entries.length === 0) return null;
  const max = Math.max(...entries.map(([, v]) => v), 1);

  return (
    <div>
      <h3 style={{ fontSize: "1rem", marginBottom: "0.9rem" }}>{title}</h3>
      <div className="bar-chart">
        {entries.map(([label, value]) => (
          <div className="bar-row" key={label}>
            <span className="bar-label" title={label}>
              {formatLabel ? formatLabel(label) : label}
            </span>
            <div className="bar-track">
              <div className="bar-fill" style={{ width: `${(value / max) * 100}%` }} />
            </div>
            <span className="bar-value">{rupees(value)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
