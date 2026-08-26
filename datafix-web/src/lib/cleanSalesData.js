import { buildColumnRenameMap, applyColumnRename } from "./columnMapping.js";
import { isBlank, standardizeText, cleanCity, cleanPaymentMode, cleanAmount } from "./textCleaners.js";
import { detectSlashDateFormat, parseDate } from "./dateParsing.js";

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

function countMissing(rows, columns) {
  let count = 0;
  for (const row of rows) for (const col of columns) if (isBlank(row[col])) count += 1;
  return count;
}

/**
 * Full cleaning pipeline. Mirrors cleaner.py's clean_sales_data() step for
 * step: column mapping is applied by the caller (auto_map_columns runs at
 * upload time, same as app.py), this function mirrors everything that
 * happens inside clean_sales_data() itself.
 *
 * Returns { cleanedRows, columns, stats }.
 */
export function cleanSalesData(rawRows) {
  const stats = { originalRows: rawRows.length };

  // Work on a copy; trim column name whitespace (same as df.columns = [c.strip() ...])
  let rows = rawRows.map((row) => {
    const clean = {};
    for (const [k, v] of Object.entries(row)) clean[k.trim()] = v;
    return clean;
  });
  const columns = rows.length ? Object.keys(rows[0]) : [];

  // --- Clean text columns first (so dedup + mismatch check compare
  // canonical values, same reasoning as cleaner.py) ---
  if (columns.includes("City")) {
    for (const row of rows) row.City = cleanCity(row.City);
  }
  if (columns.includes("Payment Mode")) {
    for (const row of rows) row["Payment Mode"] = cleanPaymentMode(row["Payment Mode"]);
  }
  if (columns.includes("Product")) {
    for (const row of rows) row.Product = standardizeText(row.Product);
  }
  if (columns.includes("Customer Name")) {
    for (const row of rows) row["Customer Name"] = standardizeText(row["Customer Name"]);
  }

  // --- Clean Amount (strip currency text) ---
  if (columns.includes("Amount")) {
    for (const row of rows) row.Amount = cleanAmount(row.Amount);
  }

  // --- Parse dates (column-aware ambiguous-date fix) ---
  if (columns.includes("Date")) {
    const { format, ambiguousCount } = detectSlashDateFormat(rows.map((r) => r.Date));
    for (const row of rows) row.Date = parseDate(row.Date, format);
    stats.dateFormatAssumed = format === "DD/MM" ? "DD/MM/YYYY" : "MM/DD/YYYY";
    stats.ambiguousDatesAssumed = ambiguousCount;
  }

  // --- Remove exact duplicates (after standardization above) ---
  const seen = new Set();
  const deduped = [];
  let duplicatesRemoved = 0;
  for (const row of rows) {
    const key = columns
      .map((c) => (c === "Date" ? (row[c] ? row[c].toISOString() : "") : String(row[c] ?? "")))
      .join("␟");
    if (seen.has(key)) {
      duplicatesRemoved += 1;
    } else {
      seen.add(key);
      deduped.push(row);
    }
  }
  rows = deduped;
  stats.duplicatesRemoved = duplicatesRemoved;

  // --- Handle missing values ---
  const fillCols = ["Quantity", "Unit Price", "Amount"].filter((c) => columns.includes(c));
  const missingBefore = countMissing(rows, columns);

  // Track which rows had a missing Qty/Unit Price/Amount *before* imputation,
  // so the trust check below doesn't flag imputation artifacts as fraud —
  // same reasoning as cleaner.py's was_imputed.
  const wasImputed = rows.map((row) => fillCols.some((c) => isBlank(row[c])));

  for (const col of fillCols) {
    const knownValues = rows.map((r) => r[col]).filter((v) => !isBlank(v));
    if (knownValues.length === 0) continue;
    const med = median(knownValues);
    for (const row of rows) if (isBlank(row[col])) row[col] = med;
  }

  for (const col of ["City", "Payment Mode", "Customer Name"]) {
    if (!columns.includes(col)) continue;
    for (const row of rows) if (isBlank(row[col])) row[col] = "Unknown";
  }

  // --- Drop rows where Date couldn't be parsed at all ---
  let unparsedDatesDropped = 0;
  let finalRows = rows;
  let finalWasImputed = wasImputed;
  if (columns.includes("Date")) {
    const keepMask = rows.map((row) => row.Date !== null);
    unparsedDatesDropped = keepMask.filter((k) => !k).length;
    finalRows = rows.filter((_, i) => keepMask[i]);
    finalWasImputed = wasImputed.filter((_, i) => keepMask[i]);
  }
  stats.unparsedDatesDropped = unparsedDatesDropped;

  const missingAfter = countMissing(finalRows, columns);
  stats.missingValuesFixed = missingBefore - missingAfter;
  stats.finalRows = finalRows.length;

  // --- Amount mismatch trust check (Quantity x Unit Price vs Amount) ---
  if (["Quantity", "Unit Price", "Amount"].every((c) => columns.includes(c))) {
    let mismatches = 0;
    finalRows.forEach((row, i) => {
      const expected = row.Quantity * row["Unit Price"];
      const isMismatch = Math.abs(row.Amount - expected) > 1.0;
      if (isMismatch && !finalWasImputed[i]) mismatches += 1;
    });
    stats.amountMismatchesFound = mismatches;
  }

  // --- Sort by Date ---
  if (columns.includes("Date")) {
    finalRows = [...finalRows].sort((a, b) => (a.Date?.getTime() ?? 0) - (b.Date?.getTime() ?? 0));
  }

  return { cleanedRows: finalRows, columns, stats };
}

export { buildColumnRenameMap, applyColumnRename };
