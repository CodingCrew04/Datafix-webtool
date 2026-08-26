function formatCell(value) {
  if (value === null || value === undefined || value === "") return "—";
  if (value instanceof Date) {
    return value.toISOString().slice(0, 10);
  }
  if (typeof value === "number") {
    return Number.isInteger(value) ? value.toString() : value.toFixed(2);
  }
  return String(value);
}

export default function DataTable({ columns, rows, maxRows = 10 }) {
  const shown = rows.slice(0, maxRows);
  return (
    <>
      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              {columns.map((c) => (
                <th key={c}>{c}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {shown.map((row, i) => (
              <tr key={i}>
                {columns.map((c) => (
                  <td key={c}>{formatCell(row[c])}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="table-caption">
        Showing {shown.length} of {rows.length} row{rows.length === 1 ? "" : "s"}.
      </p>
    </>
  );
}
