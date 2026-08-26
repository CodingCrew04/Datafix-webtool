import { formatDate } from "./dateParsing.js";

function round2(n) {
  return Math.round(n * 100) / 100;
}

function sumBy(rows, key) {
  return round2(rows.reduce((acc, r) => acc + (r[key] ?? 0), 0));
}

function groupSum(rows, groupKey, valueKey) {
  const totals = new Map();
  for (const row of rows) {
    const g = row[groupKey];
    totals.set(g, (totals.get(g) ?? 0) + (row[valueKey] ?? 0));
  }
  return [...totals.entries()]
    .map(([k, v]) => [k, round2(v)])
    .sort((a, b) => b[1] - a[1]);
}

/**
 * Port of generate_summary_stats() from report.py. Takes the cleaned rows
 * (with Date as a JS Date and numeric fields as numbers) and returns the
 * same shape of stats the original Python function produced.
 */
export function generateSummaryStats(rows, columns) {
  const stats = {};

  stats.totalSales = sumBy(rows, "Amount");
  stats.totalOrders = rows.length;
  stats.avgOrderValue = rows.length ? round2(stats.totalSales / rows.length) : 0;

  const dates = rows.map((r) => r.Date).filter(Boolean);
  if (dates.length) {
    const min = new Date(Math.min(...dates.map((d) => d.getTime())));
    const max = new Date(Math.max(...dates.map((d) => d.getTime())));
    stats.dateRange = [formatDate(min), formatDate(max)];
  } else {
    stats.dateRange = null;
  }

  if (columns.includes("Product")) {
    stats.topProducts = Object.fromEntries(groupSum(rows, "Product", "Amount").slice(0, 5));
  } else {
    stats.topProducts = {};
  }

  if (columns.includes("City")) {
    const citySales = groupSum(rows, "City", "Amount");
    stats.citySales = Object.fromEntries(citySales);
    stats.topCity = citySales.length ? citySales[0][0] : null;
  } else {
    stats.citySales = {};
    stats.topCity = null;
  }

  // Monthly trend
  const monthlyMap = new Map();
  for (const row of rows) {
    if (!row.Date) continue;
    const key = formatDate(row.Date, "month");
    monthlyMap.set(key, (monthlyMap.get(key) ?? 0) + (row.Amount ?? 0));
  }
  const monthlyEntries = [...monthlyMap.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1));
  stats.monthlySales = Object.fromEntries(monthlyEntries.map(([k, v]) => [k, round2(v)]));

  if (monthlyEntries.length >= 2) {
    const [, last] = monthlyEntries[monthlyEntries.length - 1];
    const [, prev] = monthlyEntries[monthlyEntries.length - 2];
    const growth = prev !== 0 ? ((last - prev) / prev) * 100 : 0;
    stats.lastMonthGrowthPct = Math.round(growth * 10) / 10; // matches Python's round(x, 1)
  } else {
    stats.lastMonthGrowthPct = null;
  }

  if (columns.includes("Payment Mode")) {
    stats.paymentSplit = Object.fromEntries(groupSum(rows, "Payment Mode", "Amount"));
  } else {
    stats.paymentSplit = {};
  }

  return stats;
}
