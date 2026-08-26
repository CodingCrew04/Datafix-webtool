// xlsx is loaded on demand (dynamic import) so it isn't part of the
// initial page bundle — it's only needed once someone uploads or
// downloads a file, not on first paint.
async function getXLSX() {
  return import("xlsx");
}

function parseWorkbookBuffer(XLSX, buffer) {
  const workbook = XLSX.read(buffer, { type: "array", cellDates: true });
  const sheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];

  const headerRow = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: null })[0] || [];
  const headers = headerRow.map((h) => String(h ?? "").trim()).filter((h) => h !== "");

  const rows = XLSX.utils.sheet_to_json(sheet, { defval: null, raw: true });
  return { headers, rows };
}

/**
 * Reads an uploaded File (xlsx or csv) and returns { headers, rows }
 * where rows is an array of plain objects keyed by the raw header text —
 * equivalent to pd.read_excel(...) / pd.read_csv(...) in app.py.
 */
export async function parseUploadedFile(file) {
  const XLSX = await getXLSX();
  const buffer = await file.arrayBuffer();
  return parseWorkbookBuffer(XLSX, buffer);
}

/** Loads the bundled sample dataset (public/sample-sales-data.xlsx). */
export async function loadSampleData() {
  const XLSX = await getXLSX();
  const response = await fetch("/sample-sales-data.xlsx");
  if (!response.ok) throw new Error("Could not load sample data.");
  const buffer = await response.arrayBuffer();
  return parseWorkbookBuffer(XLSX, buffer);
}

function toCell(value) {
  if (value instanceof Date) {
    return value.toISOString().slice(0, 10);
  }
  return value;
}

/** Triggers a browser download for the given Blob. */
function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

/** Exports cleaned rows as a downloadable .xlsx file (mirrors cleaned_df.to_excel). */
export async function exportCleanedXlsx(rows, columns, filename = "cleaned_sales_data.xlsx") {
  const XLSX = await getXLSX();
  const plainRows = rows.map((row) => {
    const out = {};
    for (const col of columns) out[col] = toCell(row[col]);
    return out;
  });
  const worksheet = XLSX.utils.json_to_sheet(plainRows, { header: columns });
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Cleaned Data");
  XLSX.writeFile(workbook, filename);
}

/** Exports cleaned rows as a downloadable .csv file. */
export async function exportCleanedCsv(rows, columns, filename = "cleaned_sales_data.csv") {
  const XLSX = await getXLSX();
  const plainRows = rows.map((row) => {
    const out = {};
    for (const col of columns) out[col] = toCell(row[col]);
    return out;
  });
  const worksheet = XLSX.utils.json_to_sheet(plainRows, { header: columns });
  const csv = XLSX.utils.sheet_to_csv(worksheet);
  downloadBlob(new Blob([csv], { type: "text/csv;charset=utf-8;" }), filename);
}

export { downloadBlob };
