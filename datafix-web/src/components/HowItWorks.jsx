import { useState } from "react";

const REQUIRED_COLUMNS = ["Date", "Amount"];
const RECOMMENDED_COLUMNS = ["Product", "City", "Quantity", "Unit Price", "Payment Mode"];

export default function HowItWorks() {
  const [open, setOpen] = useState(false);

  return (
    <div className="card">
      <button
        className="settings-toggle"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
      >
        {open ? "Hide" : "ℹ️ How this works / what file format do I need?"}
      </button>

      {open && (
        <div style={{ marginTop: "1.1rem" }}>
          <div className="chart-grid" style={{ gridTemplateColumns: "repeat(3, 1fr)" }}>
            <div className="empty-state" style={{ padding: "0.6rem 0.5rem" }}>
              <div style={{ fontSize: "1.9rem", marginBottom: "0.4rem" }}>📤</div>
              <div style={{ fontFamily: "Fraunces, serif", fontWeight: 600, color: "var(--text-primary)" }}>
                1. Upload
              </div>
              <div style={{ fontSize: "0.85rem" }}>Drop in your Excel or CSV file, or try the sample data.</div>
            </div>
            <div className="empty-state" style={{ padding: "0.6rem 0.5rem" }}>
              <div style={{ fontSize: "1.9rem", marginBottom: "0.4rem" }}>🧹</div>
              <div style={{ fontFamily: "Fraunces, serif", fontWeight: 600, color: "var(--text-primary)" }}>
                2. Clean
              </div>
              <div style={{ fontSize: "0.85rem" }}>
                One click fixes missing values, duplicates, and inconsistent formats.
              </div>
            </div>
            <div className="empty-state" style={{ padding: "0.6rem 0.5rem" }}>
              <div style={{ fontSize: "1.9rem", marginBottom: "0.4rem" }}>📊</div>
              <div style={{ fontFamily: "Fraunces, serif", fontWeight: 600, color: "var(--text-primary)" }}>
                3. Review &amp; Download
              </div>
              <div style={{ fontSize: "0.85rem" }}>
                Get a data-quality report, plain-English summary, and downloadable files.
              </div>
            </div>
          </div>

          <hr />

          <p style={{ fontSize: "0.9rem" }}>
            <strong>Required columns:</strong>{" "}
            {REQUIRED_COLUMNS.map((c) => (
              <code key={c} style={{ marginRight: "0.4rem" }}>{c}</code>
            ))}
          </p>
          <p style={{ fontSize: "0.9rem" }}>
            <strong>Recommended columns (for the full report):</strong>{" "}
            {RECOMMENDED_COLUMNS.map((c) => (
              <code key={c} style={{ marginRight: "0.4rem" }}>{c}</code>
            ))}
          </p>
          <p className="table-caption">
            Don't worry about exact formatting — dates in different formats, inconsistent
            city names (e.g. "delhi" vs "Delhi"), and missing values are all handled
            automatically.
          </p>
        </div>
      )}
    </div>
  );
}

export { REQUIRED_COLUMNS, RECOMMENDED_COLUMNS };
