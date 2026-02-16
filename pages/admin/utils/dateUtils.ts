// Date utility functions

// Local implementation of date manipulation to avoid dependency issues
function startOfDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

function endOfDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(23, 59, 59, 999);
  return d;
}

export function parseCustomDate(str: string) {
  if (!str) return null;
  const [datePart, timePart] = str.split(' ');
  if (!datePart) return null;
  const [d, m, y] = datePart.split('/').map(Number);
  if (!d || !m || !y) return null;
  let h = 0, min = 0, s = 0;
  if (timePart) [h, min, s] = timePart.split(':').map(Number);
  return new Date(y, m - 1, d, h, min, s);
}

export function formatTimeForDisplay(date: string | Date | null) {
  if (!date) return '';
  return new Date(date).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit'
  });
}

export function getDateRange(days = 30) {
  const today = new Date();
  const startDate = new Date(today);
  startDate.setDate(today.getDate() - days);
  // Return Date objects (local time) so the whole app uses Date instances
  return {
    start: startDate,
    end: today
  };
}

export function isDateInRange(date: Date | string | null, startDate: Date | string, endDate: Date | string) {
  // If any bound is missing, treat as unbounded (true)
  if (!date || !startDate || !endDate) return true;
  const d = date instanceof Date ? date : new Date(date);
  if (isNaN(d.getTime())) return true;
  const start = startDate instanceof Date ? startOfDay(startDate) : startOfDay(new Date(startDate));
  const end = endDate instanceof Date ? endOfDay(endDate) : endOfDay(new Date(endDate));
  return d >= start && d <= end;
}

// Formats a Date object into 'YYYY-MM-DD'. Returns empty string for null/invalid.
export function formatDate(date: Date | string | null) {
  if (!date) return '';
  try {
    const d = new Date(date);
    if (isNaN(d.getTime())) return '';
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  } catch (e) {
    return '';
  }
}

/**
 * Parses a timestamp string into a Date object.
 * Supports multiple formats including ISO, DD/MM/YYYY, and MM/DD/YYYY.
 * Logs an error if the timestamp cannot be parsed.
 * @param {string} ts - The timestamp string to parse.
 * @returns {Date|null} - The parsed Date object, or null if invalid.
 */
export function parseTimestamp(ts: string | Date | null) {
  if (!ts) return null;
  // If input is already a Date, return it
  if (ts instanceof Date) return ts;
  const str = String(ts).trim();
  // First: explicitly handle common slash-formats like DD/MM/YYYY or MM/DD/YYYY
  // Use deterministic heuristics for ambiguous forms (default to DAY-FIRST)
  const slashMatch = str.match(/(\d{1,2})\/(\d{1,2})\/(\d{2,4})(?: T:(\d{2})(?::(\d{2}))?)?/);
  if (slashMatch) {
    const p1 = parseInt(slashMatch[1], 10);
    const p2 = parseInt(slashMatch[2], 10);
    let year = parseInt(slashMatch[3], 10);
    if (year < 100) year += 2000;
    const hour = slashMatch[4] ? parseInt(slashMatch[4], 10) : 0;
    const min = slashMatch[5] ? parseInt(slashMatch[5], 10) : 0;
    const sec = slashMatch[6] ? parseInt(slashMatch[6], 10) : 0;
    
    let day, month;
    if (p1 > 12) {
      // definitely day/month/year
      day = p1;
      month = p2 - 1;
    } else if (p2 > 12) {
      // definitely month/day/year
      month = p1 - 1;
      day = p2;
    } else {
      // ambiguous: default to DAY first (DD/MM/YYYY) to match local formats
      day = p1;
      month = p2 - 1;
    }

    const date = new Date(year, month, day, hour, min, sec);
    if (!isNaN(date.getTime())) return date;
  }
  // Next: try ISO or other parsable forms using Date.parse / new Date
  // Prefer explicit ISO-like strings (containing '-' or 'T') to avoid relying on engine locale
  if (str.includes('T') || str.includes('-') || str.endsWith('Z')) {
    const isoDate = new Date(str);
    if (!isNaN(isoDate.getTime())) return isoDate;
  }
  // Final fallback: let JS attempt to parse (may still succeed for some inputs)
  const fallback = new Date(Date.parse(str));
  if (!isNaN(fallback.getTime())) return fallback;
  console.error('Failed to parse timestamp:', ts);
  return null;
}

/**
 * Formats a Date object into a human-readable string.
 * Defaults to 'YYYY-MM-DD HH:mm:ss' format.
 * @param {Date} date - The Date object to format.
 * @param {string} [format='YYYY-MM-DD HH:mm:ss'] - The desired format.
 * @returns {string} - The formatted date string.
 */
export function formatDateForDisplay(date: Date | null, format = 'YYYY-MM-DD HH:mm:ss') {
  if (!(date instanceof Date) || isNaN(date.getTime())) {
    console.error('Invalid date object:', date);
    return 'Invalid Date';
  }
  const pad = (num: number) => String(num).padStart(2, '0');
  const year = date.getFullYear();
  const month = pad(date.getMonth() + 1);
  const day = pad(date.getDate());
  const hours = pad(date.getHours());
  const minutes = pad(date.getMinutes());
  const seconds = pad(date.getSeconds());
  return format
    .replace('YYYY', String(year))
    .replace('MM', month)
    .replace('DD', day)
    .replace('HH', hours)
    .replace('mm', minutes)
    .replace('ss', seconds);
}
