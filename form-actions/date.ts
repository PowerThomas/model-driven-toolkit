import { addDays, dayFor, isDate } from '../core/day';
import { FormContext } from '../core/form/form';
import { SettingError } from '../core/parameters';

type Move = (date: Date, count: number) => Date;

/** The same day in another month, or the last day when that month is shorter. */
function addMonths(date: Date, months: number): Date {
  const first = new Date(date.getFullYear(), date.getMonth() + months, 1);
  const lastDay = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  return new Date(first.getFullYear(), first.getMonth(), Math.min(date.getDate(), lastDay));
}

const UNITS = new Map<string, Move>([
  ['day', addDays],
  ['week', (date, count) => addDays(date, count * 7)],
  ['month', addMonths],
  ['year', (date, count) => addMonths(date, count * 12)],
]);

const withTimeOf = (day: Date, time: Date) => {
  const result = new Date(day);
  result.setHours(time.getHours(), time.getMinutes(), time.getSeconds(), time.getMilliseconds());
  return result;
};

const mistake = (text: string) =>
  new SettingError(
    `"${text}" must be "today", "now", a date such as "2027-01-31", or a date column of this form, with a number of days, weeks, months or years, such as "today + 14" or "contoso_startdate + 12 months - 1 day".`,
  );

/** One step, such as "+ 12 months". Without a unit it is a number of days. */
function step(text: string, part: string): (date: Date) => Date {
  const [, sign, amount, unit] = /^([+-])\s*(\d{1,4})\s*([a-z]*)$/i.exec(part) ?? [];
  const move = UNITS.get((unit || 'day').toLowerCase().replace(/s$/, ''));
  if (!amount || !move) {
    throw mistake(text);
  }
  const count = Number(`${sign}${amount}`);
  return (date) => withTimeOf(move(date, count), date);
}

function startOf(form: FormContext, text: string, name: string): Date | undefined {
  if (name === 'now') {
    return new Date();
  }
  const day = dayFor(name);
  if (day) {
    return day;
  }
  const column = form.getAttribute(name);
  if (column?.getAttributeType() !== 'datetime') {
    throw mistake(text);
  }
  const value = column.getValue();
  return isDate(value) ? value : undefined;
}

/** "today + 14", or "contoso_startdate + 12 months - 1 day". Undefined when that column is empty. */
export function dateFor(form: FormContext, text: string): Date | undefined {
  const fixed = dayFor(text);
  if (fixed) {
    return fixed;
  }
  const [name, ...parts] = text.split(/(?=[+-])/).map((part) => part.trim());
  const steps = parts.map((part) => step(text, part));
  const start = startOf(form, text, name);
  return start && steps.reduce((date, next) => next(date), start);
}
