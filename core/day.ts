/** The form and a script can be in different windows, and then "instanceof Date" is never true. */
export const isDate = (value: unknown): value is Date =>
  Object.prototype.toString.call(value) === '[object Date]';

/** "today", "today + 7" and "today - 7". */
function daysFromToday(text: string): number {
  const days = text.replace(/\s/g, '').replace(/^today/, '');
  const isKnown = days === '' || /^[+-]\d+$/.test(days);
  return text.startsWith('today') && isKnown ? Number(days) : NaN;
}

export function addDays(day: Date, days: number): Date {
  return new Date(day.getFullYear(), day.getMonth(), day.getDate() + days);
}

function fixedDay(text: string): Date | undefined {
  const [year, month, day] = /^\d{4}-\d{2}-\d{2}$/.test(text) ? text.split('-').map(Number) : [];
  const date = new Date(year, month - 1, day);
  // 31 February would become a day in March.
  return date.getMonth() === month - 1 ? date : undefined;
}

/** A day in the settings: "today", "today + 7" or "2027-01-31". Undefined for any other text. */
export function dayFor(text: string): Date | undefined {
  const days = daysFromToday(text);
  return Number.isNaN(days) ? fixedDay(text) : addDays(new Date(), days);
}
