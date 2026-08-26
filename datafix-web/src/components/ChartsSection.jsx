import SimpleBarChart from "./SimpleBarChart";

export default function ChartsSection({ stats, columns }) {
  const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const formatMonth = (key) => {
    const [y, m] = key.split("-");
    return `${monthNames[parseInt(m, 10) - 1]} ${y}`;
  };

  return (
    <div className="card">
      <div className="step-header">
        <span className="step-badge">📊</span>
        <span className="step-title">Visual Report</span>
      </div>

      <div className="chart-grid">
        <SimpleBarChart title="Monthly Sales Trend" data={stats.monthlySales} formatLabel={formatMonth} />
        {columns.includes("Product") ? (
          <SimpleBarChart title="Top 5 Products by Revenue" data={stats.topProducts} />
        ) : (
          <p className="table-caption">Add a "Product" column to see top products.</p>
        )}
        {columns.includes("City") ? (
          <SimpleBarChart title="Sales by City" data={stats.citySales} />
        ) : (
          <p className="table-caption">Add a "City" column to see the city breakdown.</p>
        )}
        {columns.includes("Payment Mode") ? (
          <SimpleBarChart title="Sales by Payment Mode" data={stats.paymentSplit} />
        ) : (
          <p className="table-caption">Add a "Payment Mode" column to see the payment breakdown.</p>
        )}
      </div>
    </div>
  );
}
