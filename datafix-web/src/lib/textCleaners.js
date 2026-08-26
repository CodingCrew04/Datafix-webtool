// Ported from cleaner.py — _standardize_text, _clean_city, _clean_payment_mode,
// _clean_amount. Same normalization tables, same regex-based currency stripping.

export function isBlank(value) {
  return value === null || value === undefined || value === "" ||
    (typeof value === "number" && Number.isNaN(value));
}

function titleCase(str) {
  return str
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

/** Trim whitespace and title-case a text value, passing through blanks. */
export function standardizeText(value) {
  if (isBlank(value)) return value;
  return titleCase(String(value).trim());
}

const CITY_MAP = {
  delhi: "Delhi", "new delhi": "Delhi", dilli: "Delhi",
  mumbai: "Mumbai", bombay: "Mumbai",
  bangalore: "Bangalore", bengaluru: "Bangalore",
  pune: "Pune",
};

/** Map known city name variants to a single canonical form. */
export function cleanCity(value) {
  if (isBlank(value)) return value;
  const v = String(value).trim().toLowerCase();
  return CITY_MAP[v] ?? titleCase(v);
}

const PAYMENT_MAP = {
  cash: "Cash", upi: "UPI", card: "Card", online: "Online",
};

/** Standardize payment mode casing/spelling. */
export function cleanPaymentMode(value) {
  if (isBlank(value)) return value;
  const v = String(value).trim().toLowerCase();
  return PAYMENT_MAP[v] ?? titleCase(v);
}

/** Strip currency symbols/text (Rs., INR, ₹, commas) and return a float, or null. */
export function cleanAmount(value) {
  if (isBlank(value)) return null;
  if (typeof value === "number") return value;
  let text = String(value);
  // Strip currency words/prefixes first — same reasoning as cleaner.py:
  // stripping non-digit chars before removing "Rs." would leave a stray
  // dot (e.g. "Rs. 4,244.58" -> ".4244.58") and break parseFloat.
  text = text.replace(/\brs\.?|\binr\b|\brupees?\b|₹/gi, "");
  const cleaned = text.replace(/[^\d.]/g, "");
  const parsed = parseFloat(cleaned);
  return Number.isNaN(parsed) ? null : parsed;
}
