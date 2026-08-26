import { useState } from "react";
import DataTable from "./DataTable";

export default function BeforeAfterPreview({ rawRows, rawColumns, cleanedRows, cleanedColumns }) {
  const [tab, setTab] = useState("after");

  return (
    <div className="card">
      <div className="step-header">
        <span className="step-badge">🔁</span>
        <span className="step-title">Before / After</span>
      </div>

      <div className="tab-row">
        <button
          className={`tab-btn ${tab === "before" ? "active" : ""}`}
          onClick={() => setTab("before")}
        >
          Before (raw)
        </button>
        <button
          className={`tab-btn ${tab === "after" ? "active" : ""}`}
          onClick={() => setTab("after")}
        >
          After (cleaned)
        </button>
      </div>

      {tab === "before" ? (
        <DataTable columns={rawColumns} rows={rawRows} />
      ) : (
        <DataTable columns={cleanedColumns} rows={cleanedRows} />
      )}
    </div>
  );
}
