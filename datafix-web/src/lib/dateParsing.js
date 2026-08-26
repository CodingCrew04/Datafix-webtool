// Ported from cleaner.py's _parse_date / _detect_slash_date_format
// (post bug-fix version). Handles the same 5 formats the sample data uses:
// DD/MM/YYYY, MM/DD/YYYY, YYYY-MM-DD, DD-MM-YYYY, "D Mon YYYY".

const SLASH_RE = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/;
const ISO_RE = /^(\d{4})-(\d{1,2})-(\d{1,2})$/;
const DASH_DMY_RE = /^(\d{1,2})-(\d{1,2})-(\d{4})$/;
const D_MON_Y_RE = /^(\d{1,2})\s+([A-Za-z]{3,})\s+(\d{4})$/;

const MONTH_ABBR = {
  jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5,
  jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11,
};

function makeDate(year, monthIndex, day) {
  if (monthIndex < 0 || monthIndex > 11 || day < 1 || day > 31) return null;
  const d = new Date(Date.UTC(year, monthIndex, day));
  // Guard against JS's lenient date rollover (e.g. Feb 30 -> Mar 2)
  if (d.getUTCFullYear() !== year || d.getUTCMonth() !== monthIndex || d.getUTCDate() !== day) {
    return null;
  }
  return d;
}

/**
 * Decide whether "N/N/YYYY" dates in this column are DD/MM/YYYY or
 * MM/DD/YYYY, using unambiguous values (where one number > 12 rules out
 * one interpretation) and a majority vote for the rest.
 *
 * This is the fix for the bug where ambiguous dates (e.g. "03/12/2026")
 * were always silently read as DD/MM regardless of the file's real
 * convention. See cleaner.py's _detect_slash_date_format for the full
 * writeup of why this matters.
 *
 * Returns { format: "DD/MM" | "MM/DD", ambiguousCount }.
 */
export function detectSlashDateFormat(values) {
  let dayFirstVotes = 0;
  let monthFirstVotes = 0;
  let ambiguousCount = 0;

  for (const value of values) {
    if (isBlankValue(value)) continue;
    const match = SLASH_RE.exec(String(value).trim());
    if (!match) continue;
    const first = parseInt(match[1], 10);
    const second = parseInt(match[2], 10);
    if (first > 12 && second <= 12) {
      dayFirstVotes += 1;
    } else if (second > 12 && first <= 12) {
      monthFirstVotes += 1;
    } else {
      ambiguousCount += 1;
    }
  }

  const format = monthFirstVotes > dayFirstVotes ? "MM/DD" : "DD/MM";
  return { format, ambiguousCount };
}

function isBlankValue(v) {
  return v === null || v === undefined || v === "";
}

/**
 * Parse a single date value using the detected slash-format convention
 * for this column, falling back through the other known formats.
 * Returns a UTC Date, or null if unparseable (equivalent to pandas NaT).
 */
export function parseDate(value, slashFormat = "DD/MM") {
  if (isBlankValue(value)) return null;
  if (value instanceof Date) return value;

  const text = String(value).trim();

  let match = SLASH_RE.exec(text);
  if (match) {
    const a = parseInt(match[1], 10);
    const b = parseInt(match[2], 10);
    const year = parseInt(match[3], 10);
    // Try the detected convention first; fall back to the other one if
    // it's invalid (e.g. "month" > 12) — this is what correctly resolves
    // *unambiguous* dates regardless of which convention was guessed.
    const attempts =
      slashFormat === "MM/DD"
        ? [makeDate(year, a - 1, b), makeDate(year, b - 1, a)]
        : [makeDate(year, b - 1, a), makeDate(year, a - 1, b)];
    return attempts[0] ?? attempts[1] ?? null;
  }

  match = ISO_RE.exec(text);
  if (match) {
    return makeDate(parseInt(match[1], 10), parseInt(match[2], 10) - 1, parseInt(match[3], 10));
  }

  match = DASH_DMY_RE.exec(text);
  if (match) {
    return makeDate(parseInt(match[3], 10), parseInt(match[2], 10) - 1, parseInt(match[1], 10));
  }

  match = D_MON_Y_RE.exec(text);
  if (match) {
    const monthIdx = MONTH_ABBR[match[2].toLowerCase().slice(0, 3)];
    if (monthIdx !== undefined) {
      return makeDate(parseInt(match[3], 10), monthIdx, parseInt(match[1], 10));
    }
  }

  // Last resort: let the JS Date constructor guess.
  const guessed = new Date(text);
  return Number.isNaN(guessed.getTime()) ? null : guessed;
}

export function formatDate(date, style = "short") {
  if (!date) return "";
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const d = date.getUTCDate().toString().padStart(2, "0");
  const m = months[date.getUTCMonth()];
  const y = date.getUTCFullYear();
  if (style === "month") return `${y}-${(date.getUTCMonth() + 1).toString().padStart(2, "0")}`;
  return `${d} ${m} ${y}`;
}
