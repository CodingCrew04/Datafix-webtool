// Ported from cleaner.py — COLUMN_ALIASES / FALLBACK_KEYWORDS / auto_map_columns.
// Same alias lists, same two-pass matching order, same behavior.

export const COLUMN_ALIASES = {
  Date: [
    "date", "orderdate", "saledate", "billdate", "transactiondate",
    "invoicedate", "purchasedate", "txndate", "dateofsale", "dt",
    "billingdate", "deliverydate", "entrydate", "day", "timestamp",
    "transactiontime", "createddate", "dateofpurchase",
  ],
  // NOTE: "price" is an alias for both Amount and Unit Price, and Amount
  // is checked first (object key order matters below, same as the Python
  // dict order) — so a plain "Price" column always maps to Amount, never
  // Unit Price. Ported as-is from cleaner.py's documented behavior.
  Amount: [
    "amount", "totalamount", "total", "saleamount", "grandtotal",
    "netamount", "value", "price", "revenue", "totalprice",
    "totalvalue", "billamount", "invoiceamount", "netvalue",
    "totalsales", "salevalue", "finalamount", "amountpaid", "cost",
  ],
  Product: [
    "product", "item", "productname", "itemname", "description",
    "sku", "itemdescription", "productdescription", "goods",
    "article", "material", "productcode", "itemcode",
  ],
  City: [
    "city", "location", "town", "branch", "region", "area",
    "state", "district", "market", "store", "outlet", "zone",
    "place", "address",
  ],
  Quantity: [
    "quantity", "qty", "units", "count", "noofunits", "unitsold",
    "pieces", "nos", "quantitysold", "qtysold",
  ],
  "Unit Price": [
    "unitprice", "price", "rate", "perunitprice", "unitcost",
    "priceperunit", "mrp", "sellingprice", "costperunit",
  ],
  "Payment Mode": [
    "paymentmode", "payment", "paymentmethod", "mode", "paytype",
    "paymenttype", "modeofpayment", "paymentchannel", "paidvia",
  ],
  "Customer Name": [
    "customername", "customer", "clientname", "buyer", "name",
    "clientele", "purchaser", "consumername", "custname",
  ],
};

export const FALLBACK_KEYWORDS = {
  Date: ["date", "dt"],
  Amount: ["amount", "total", "revenue", "value", "price", "sales"],
  Product: ["product", "item", "sku"],
  City: ["city", "location", "region", "branch", "store"],
  Quantity: ["qty", "quantity", "units"],
  "Payment Mode": ["payment", "paymode"],
  "Customer Name": ["customer", "client", "buyer", "name"],
};

export function normalizeColumnName(name) {
  return String(name).toLowerCase().replace(/[^a-z0-9]/g, "");
}

/**
 * Given raw headers, returns a rename map { originalHeader: standardName }.
 * Mirrors auto_map_columns()'s two-pass logic exactly:
 *   1. exact alias match
 *   2. fallback substring/keyword match
 * Already-standard headers are never reassigned; a standard name is never
 * claimed by more than one original column.
 */
export function buildColumnRenameMap(headers) {
  const normalizedToOriginal = new Map();
  for (const h of headers) normalizedToOriginal.set(normalizeColumnName(h), h);

  const renameMap = {};
  const claimed = new Set(headers.filter((h) => h in COLUMN_ALIASES));

  // Pass 1: exact alias match
  for (const [standardName, aliases] of Object.entries(COLUMN_ALIASES)) {
    if (claimed.has(standardName)) continue;
    for (const alias of aliases) {
      const normalizedAlias = normalizeColumnName(alias);
      if (normalizedToOriginal.has(normalizedAlias)) {
        const originalCol = normalizedToOriginal.get(normalizedAlias);
        if (!(originalCol in renameMap)) {
          renameMap[originalCol] = standardName;
          claimed.add(standardName);
          break;
        }
      }
    }
  }

  // Pass 2: fallback keyword (substring) match
  const alreadyMapped = new Set(Object.keys(renameMap));
  for (const [standardName, keywords] of Object.entries(FALLBACK_KEYWORDS)) {
    if (claimed.has(standardName)) continue;
    for (const [normalizedCol, originalCol] of normalizedToOriginal) {
      if (alreadyMapped.has(originalCol)) continue;
      if (keywords.some((kw) => normalizedCol.includes(kw))) {
        renameMap[originalCol] = standardName;
        claimed.add(standardName);
        alreadyMapped.add(originalCol);
        break;
      }
    }
  }

  return renameMap;
}

/** Applies a rename map to an array of row objects (like df.rename(columns=...)). */
export function applyColumnRename(rows, renameMap) {
  return rows.map((row) => {
    const newRow = {};
    for (const [key, value] of Object.entries(row)) {
      const newKey = renameMap[key] ?? key;
      newRow[newKey] = value;
    }
    return newRow;
  });
}
