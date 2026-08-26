// Port of summary.py's _rule_based_summary(). Same phrasing, same logic.
// This always runs client-side and instantly — the optional AI-enhanced
// version (via the Netlify function) is layered on top of this, not a
// replacement for it, exactly like the original Groq-with-fallback design.

function formatRupees(n) {
  // Matches Python's f"{x:,.0f}" — plain thousands grouping, not the
  // Indian lakh/crore grouping 'en-IN' would produce.
  return `₹${Math.round(n).toLocaleString("en-US")}`;
}

export function generateRuleBasedSummary(stats) {
  const lines = [];

  const { totalSales = 0, totalOrders = 0, dateRange } = stats;

  if (dateRange) {
    lines.push(
      `Between ${dateRange[0]} and ${dateRange[1]}, total sales reached ${formatRupees(totalSales)} across ${totalOrders} orders.`
    );
  } else {
    lines.push(`Total sales reached ${formatRupees(totalSales)} across ${totalOrders} orders.`);
  }

  const growth = stats.lastMonthGrowthPct;
  if (growth !== null && growth !== undefined) {
    if (growth > 100) {
      lines.push("Sales rose sharply in the most recent month compared to before.");
    } else if (growth > 5) {
      lines.push(`Sales grew ${growth}% compared to the previous month — a strong upward trend.`);
    } else if (growth < -50) {
      lines.push("Sales dropped sharply in the most recent month — worth a closer look.");
    } else if (growth < -5) {
      lines.push(`Sales dropped ${Math.abs(growth)}% compared to the previous month — worth a closer look.`);
    } else {
      lines.push("Sales stayed roughly steady compared to the previous month.");
    }
  }

  const topProducts = stats.topProducts ?? {};
  const topProductEntries = Object.entries(topProducts);
  if (topProductEntries.length) {
    const [name, value] = topProductEntries[0];
    lines.push(`${name} was the best-selling product, bringing in ${formatRupees(value)} in revenue.`);
  }

  const topCity = stats.topCity;
  const citySales = stats.citySales ?? {};
  if (topCity && topCity in citySales) {
    lines.push(`${topCity} was the leading market by sales, contributing ${formatRupees(citySales[topCity])}.`);
  }

  const paymentSplit = stats.paymentSplit ?? {};
  const paymentEntries = Object.entries(paymentSplit);
  if (paymentEntries.length) {
    const [topPayment, topValue] = paymentEntries[0];
    const totalPayment = paymentEntries.reduce((a, [, v]) => a + v, 0);
    const pct = totalPayment ? (topValue / totalPayment) * 100 : 0;
    if (pct > 40) {
      lines.push(`${topPayment} was the most popular payment method, used in about ${pct.toFixed(0)}% of sales.`);
    }
  }

  lines.push(
    "Keep an eye on the monthly trend above to spot patterns early and plan stock or promotions accordingly."
  );

  return lines.join(" ");
}
