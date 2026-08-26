import { isBlank } from "./textCleaners.js";

const SLASH_RE = /^\d{1,2}\/\d{1,2}\/\d{4}$/;
const ISO_RE = /^\d{4}-\d{1,2}-\d{1,2}$/;
const DASH_DMY_RE = /^\d{1,2}-\d{1,2}-\d{4}$/;
const D_MON_Y_RE = /^\d{1,2}\s+[A-Za-z]{3,}\s+\d{4}$/;
const CURRENCY_RE = /rs\.?|inr|₹|rupees?/i;
const NUMERIC_RE = /^-?\d+(\.\d+)?$/;

function dateShape(value) {
  if (isBlank(value)) return null;
  const text = String(value).trim();
  if (SLASH_RE.test(text)) return "slash"; // ambiguous DD/MM vs MM/DD
  if (ISO_RE.test(text)) return "iso";
  if (DASH_DMY_RE.test(text)) return "dash-dmy";
  if (D_MON_Y_RE.test(text)) return "d-mon-y";
  return "other";
}

/**
 * Scans the raw (pre-cleaning) rows for common data quality problems and
 * returns a list of human-readable issue descriptions, each tagged with a
 * severity, for the "Detected Issues" panel shown right after upload.
 */
export function detectDataQualityIssues(rows, columns) {
  const issues = [];
  const total = rows.length;
  if (total === 0) return issues;

  // --- Missing values, per column ---
  const missingCounts = {};
  for (const col of columns) {
    let count = 0;
    for (const row of rows) if (isBlank(row[col])) count += 1;
    if (count > 0) missingCounts[col] = count;
  }
  const missingTotal = Object.values(missingCounts).reduce((a, b) => a + b, 0);
  if (missingTotal > 0) {
    const cols = Object.entries(missingCounts)
      .sort((a, b) => b[1] - a[1])
      .map(([c, n]) => `${c} (${n})`)
      .join(", ");
    issues.push({
      severity: "warning",
      icon: "🕳️",
      title: `${missingTotal} missing value${missingTotal === 1 ? "" : "s"} found`,
      detail: `Affected columns: ${cols}`,
    });
  }

  // --- Duplicate rows ---
  const seen = new Set();
  let duplicates = 0;
  for (const row of rows) {
    const key = columns.map((c) => String(row[c] ?? "")).join("␟");
    if (seen.has(key)) duplicates += 1;
    else seen.add(key);
  }
  if (duplicates > 0) {
    issues.push({
      severity: "warning",
      icon: "📑",
      title: `${duplicates} duplicate row${duplicates === 1 ? "" : "s"} detected`,
      detail: "Exact repeats will be removed during cleaning.",
    });
  }

  // --- Inconsistent text casing/spelling (City, Payment Mode, Product) ---
  for (const col of ["City", "Payment Mode", "Product"]) {
    if (!columns.includes(col)) continue;
    const rawValues = new Set();
    const normalizedValues = new Set();
    for (const row of rows) {
      if (isBlank(row[col])) continue;
      rawValues.add(String(row[col]).trim());
      normalizedValues.add(String(row[col]).trim().toLowerCase());
    }
    if (rawValues.size > normalizedValues.size) {
      const examples = [...rawValues].slice(0, 4).join('", "');
      issues.push({
        severity: "info",
        icon: "🔤",
        title: `Inconsistent formatting in "${col}"`,
        detail: `${rawValues.size} raw variants collapse to ${normalizedValues.size} distinct values — e.g. "${examples}"`,
      });
    }
  }

  // --- Mixed / ambiguous date formats ---
  if (columns.includes("Date")) {
    const shapes = new Set();
    let unrecognized = 0;
    for (const row of rows) {
      const shape = dateShape(row.Date);
      if (shape === null) continue;
      if (shape === "other") unrecognized += 1;
      else shapes.add(shape);
    }
    if (shapes.size > 1) {
      issues.push({
        severity: "warning",
        icon: "📅",
        title: "Mixed date formats detected",
        detail: `Found ${shapes.size} different date patterns in the same column (e.g. DD/MM/YYYY and YYYY-MM-DD mixed together).`,
      });
    }
    if (unrecognized > 0) {
      issues.push({
        severity: "error",
        icon: "❓",
        title: `${unrecognized} date value${unrecognized === 1 ? "" : "s"} in an unrecognized format`,
        detail: "These rows will be dropped if they can't be parsed during cleaning.",
      });
    }
  }

  // --- Currency-formatted / non-numeric Amount values ---
  if (columns.includes("Amount")) {
    let currencyFormatted = 0;
    let nonNumeric = 0;
    for (const row of rows) {
      if (isBlank(row.Amount)) continue;
      const text = String(row.Amount).trim();
      if (typeof row.Amount === "number") continue;
      if (CURRENCY_RE.test(text)) currencyFormatted += 1;
      else if (!NUMERIC_RE.test(text.replace(/,/g, ""))) nonNumeric += 1;
    }
    if (currencyFormatted > 0) {
      issues.push({
        severity: "info",
        icon: "💱",
        title: `${currencyFormatted} "Amount" value${currencyFormatted === 1 ? "" : "s"} include currency text`,
        detail: 'e.g. "Rs. 1,234.56" instead of a plain number — will be stripped during cleaning.',
      });
    }
    if (nonNumeric > 0) {
      issues.push({
        severity: "error",
        icon: "⚠️",
        title: `${nonNumeric} invalid "Amount" value${nonNumeric === 1 ? "" : "s"}`,
        detail: "Couldn't be read as a number even after removing currency text.",
      });
    }
  }

  // --- Wrong data type: numeric-looking columns with non-numeric text ---
  for (const col of ["Quantity", "Unit Price"]) {
    if (!columns.includes(col)) continue;
    let bad = 0;
    for (const row of rows) {
      if (isBlank(row[col])) continue;
      if (typeof row[col] === "number") continue;
      if (!NUMERIC_RE.test(String(row[col]).trim().replace(/,/g, ""))) bad += 1;
    }
    if (bad > 0) {
      issues.push({
        severity: "error",
        icon: "🔢",
        title: `${bad} non-numeric value${bad === 1 ? "" : "s"} in "${col}"`,
        detail: "This column is expected to be numeric.",
      });
    }
  }

  return issues;
}
