/**
 * Date utilities for timezone handling
 * 
 * This app is designed for India (IST = UTC+5:30)
 * MongoDB stores dates in UTC, so we need to convert IST boundaries to UTC for queries
 */

// IST offset in milliseconds (5 hours 30 minutes)
const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

/**
 * Get current date/time in IST
 */
export function getISTNow(): Date {
  return new Date();
}

/**
 * Format date as YYYY-MM-DD in IST timezone
 */
export function formatDateIST(date: Date): string {
  // Create a date adjusted for IST display
  const istDate = new Date(date.getTime() + IST_OFFSET_MS);
  return istDate.toISOString().split('T')[0];
}

/**
 * Parse a date string (YYYY-MM-DD) as IST and return UTC Date
 * 
 * When user sends "2024-12-04", they mean Dec 4 in IST, not UTC.
 * This function interprets the date as IST.
 * 
 * @param dateStr - Date string in YYYY-MM-DD format
 * @returns Date object representing midnight IST in UTC
 */
export function parseDateAsIST(dateStr: string): Date {
  // Parse the date string components
  const [year, month, day] = dateStr.split('-').map(Number);
  
  // Create date as IST midnight (which we then convert to UTC)
  // IST is UTC+5:30, so IST midnight = UTC previous day 18:30
  const istMidnight = new Date(Date.UTC(year, month - 1, day, 0, 0, 0, 0));
  
  // Subtract IST offset to get the UTC equivalent of IST midnight
  return new Date(istMidnight.getTime() - IST_OFFSET_MS);
}

/**
 * Get the start and end of a day in IST, returned as UTC Date objects
 * for MongoDB queries
 * 
 * @param date - Date object or date string (YYYY-MM-DD)
 * @returns { startOfDay, endOfDay } in UTC representing IST day boundaries
 */
export function getDayRangeIST(date: Date | string): { startOfDay: Date; endOfDay: Date } {
  let dateStr: string;
  
  if (typeof date === 'string') {
    dateStr = date;
  } else {
    // Convert Date to IST date string
    dateStr = formatDateIST(date);
  }
  
  // Parse as IST midnight
  const startOfDay = parseDateAsIST(dateStr);
  
  // End of day is 23:59:59.999 IST
  const endOfDay = new Date(startOfDay.getTime() + 24 * 60 * 60 * 1000 - 1);
  
  return { startOfDay, endOfDay };
}

/**
 * Get today's date range in IST
 */
export function getTodayRangeIST(): { startOfDay: Date; endOfDay: Date } {
  const now = new Date();
  const todayIST = formatDateIST(now);
  return getDayRangeIST(todayIST);
}

/**
 * Format a UTC date to IST for display
 * Returns object with date and time strings
 */
export function formatForDisplay(utcDate: Date): { date: string; time: string; dateTime: string } {
  // Add IST offset to get IST time
  const istDate = new Date(utcDate.getTime() + IST_OFFSET_MS);
  
  const date = istDate.toISOString().split('T')[0];
  const time = istDate.toISOString().split('T')[1].substring(0, 8);
  const dateTime = `${date} ${time} IST`;
  
  return { date, time, dateTime };
}

/**
 * Check if a date falls within today (IST)
 */
export function isToday(date: Date): boolean {
  const { startOfDay, endOfDay } = getTodayRangeIST();
  return date >= startOfDay && date <= endOfDay;
}

export default {
  getISTNow,
  formatDateIST,
  parseDateAsIST,
  getDayRangeIST,
  getTodayRangeIST,
  formatForDisplay,
  isToday,
};

