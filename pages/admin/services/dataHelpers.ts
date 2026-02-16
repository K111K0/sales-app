/**
 * dataHelpers.ts - FRESH START
 * Utility functions for data transformation
 * All legacy analytics schema references removed
 */

/**
 * Parse a date value from various formats
 */
export const parseDate = (value: unknown): Date => {
  try {
    if (!value) return new Date();
    
    const dateStr = String(value).trim();
    
    // Try ISO format first
    const isoDate = new Date(dateStr);
    if (!isNaN(isoDate.getTime())) {
      return isoDate;
    }

    return new Date();
  } catch (e) {
    return new Date();
  }
};

/**
 * Parse date value or return null
 */
export const parseDateValue = (value: unknown): Date | null => {
  const date = parseDate(value);
  return !isNaN(date.getTime()) ? date : null;
};

/**
 * Normalize identity strings for matching
 */
export const normalizeIdentity = (value: unknown): string => {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/[^\w\s@._-]/g, '');
};

/**
 * Parse a number safely
 */
export const parseNumber = (value: unknown): number => {
  if (typeof value === 'number') return value;
  if (!value) return 0;
  
  const parsed = parseFloat(String(value));
  return isNaN(parsed) ? 0 : parsed;
};

/**
 * Format currency
 */
export const formatCurrency = (amount: number, currency = 'SAR'): string => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency
  }).format(amount);
};

/**
 * Format date
 */
export const formatDate = (date: Date | string, locale = 'en-US'): string => {
  const d = typeof date === 'string' ? parseDate(date) : date;
  return d.toLocaleDateString(locale);
};

export default {
  parseDate,
  parseDateValue,
  normalizeIdentity,
  parseNumber,
  formatCurrency,
  formatDate
};
