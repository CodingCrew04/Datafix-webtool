import { useRef, useState } from "react";

export default function FileUploader({ onFileSelected, onUseSample, busy }) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);

  function handleFiles(files) {
    if (files && files[0]) onFileSelected(files[0]);
  }

  return (
    <div className="card">
      <div className="step-header">
        <span className="step-badge">📤</span>
        <span className="step-title">Get Started</span>
      </div>

      <div
        className={`uploader ${dragging ? "dragging" : ""}`}
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          handleFiles(e.dataTransfer.files);
        }}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") inputRef.current?.click();
        }}
      >
        <div className="uploader-icon">📁</div>
        <div className="uploader-title">Drop your sales file here, or click to browse</div>
        <div className="uploader-desc">Accepts .xlsx and .csv files</div>
        <input
          ref={inputRef}
          type="file"
          accept=".xlsx,.csv"
          onChange={(e) => handleFiles(e.target.files)}
        />
      </div>

      <p style={{ textAlign: "center", marginTop: "1rem", color: "var(--text-muted)" }}>
        No file handy?{" "}
        <button className="sample-link" onClick={onUseSample} disabled={busy}>
          Try it with sample demo data
        </button>
      </p>
    </div>
  );
}
