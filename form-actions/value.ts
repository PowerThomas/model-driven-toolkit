import { choiceNumbers } from '../core/form/choice-column';
import { EditableColumn, FormEvent } from '../core/form/form';
import { SettingError } from '../core/parameters';

type Reader = (column: EditableColumn, text: string, event: FormEvent) => unknown;

function withinRange(column: EditableColumn, value: number): number {
  const min = column.getMin?.() ?? value;
  const max = column.getMax?.() ?? value;
  if (value < min || value > max) {
    throw new SettingError(
      `${String(value)} does not fit. The column allows ${String(min)} to ${String(max)}.`,
    );
  }
  return value;
}

function numberValue(column: EditableColumn, text: string): number {
  const value = /^-?[\d.]+$/.test(text) ? Number(text) : NaN;
  if (Number.isNaN(value)) {
    throw new SettingError(`"${text}" must be a number, for example "1250.50".`);
  }
  if (column.getAttributeType() === 'integer' && !Number.isInteger(value)) {
    throw new SettingError(`"${text}" must be a whole number.`);
  }
  return withinRange(column, value);
}

function textValue(column: EditableColumn, text: string): string {
  const max = column.getMaxLength?.() ?? text.length;
  if (text.length > max) {
    throw new SettingError(`the text is too long. The column allows ${String(max)} characters.`);
  }
  return text;
}

/** "today", "today + 7" and "today - 7". */
function daysFromToday(text: string): number {
  const days = text.replace(/\s/g, '').replace(/^today/, '');
  const isKnown = days === '' || /^[+-]\d+$/.test(days);
  return text.startsWith('today') && isKnown ? Number(days) : NaN;
}

function fixedDate(text: string): Date {
  const [year, month, day] = /^\d{4}-\d{2}-\d{2}$/.test(text) ? text.split('-').map(Number) : [];
  const date = new Date(year, month - 1, day);
  // 31 February would become a day in March.
  return date.getMonth() === month - 1 ? date : new Date(NaN);
}

function dateValue(_column: EditableColumn, text: string): Date {
  const now = new Date();
  if (text === 'now') {
    return now;
  }
  const days = daysFromToday(text);
  const date = Number.isNaN(days)
    ? fixedDate(text)
    : new Date(now.getFullYear(), now.getMonth(), now.getDate() + days);
  if (Number.isNaN(date.getTime())) {
    throw new SettingError(
      `"${text}" must be "today", "today + 7", "now" or a date such as "2027-01-31".`,
    );
  }
  return date;
}

function userValue(column: EditableColumn, text: string, event: FormEvent): unknown {
  const tables = column.controls.get().flatMap((field) => field.getEntityTypes?.() ?? []);
  if (text !== 'me' || !tables.includes('systemuser')) {
    throw new SettingError(
      `a lookup column can only get "me", the current user, and only when it is a lookup to a user.`,
    );
  }
  const { userId, userName } = event.getContext().userSettings;
  return [{ id: userId, name: userName, entityType: 'systemuser' }];
}

const oneChoice: Reader = (column, text) => {
  const [number] = choiceNumbers(column, [text]);
  return number;
};

const READERS = new Map<string, Reader>([
  ['boolean', (column, text, event) => oneChoice(column, text, event) === 1],
  ['optionset', oneChoice],
  ['multiselectoptionset', (column, text) => [...choiceNumbers(column, text.split(/\s*,\s*/))]],
  ['string', textValue],
  ['memo', textValue],
  ['integer', numberValue],
  ['decimal', numberValue],
  ['double', numberValue],
  ['money', numberValue],
  ['datetime', dateValue],
  ['lookup', userValue],
]);

/** Reads the value from the settings, in the type of the column. */
export function valueFor(
  column: EditableColumn,
  text: string | undefined,
  event: FormEvent,
): unknown {
  if (!text) {
    throw new SettingError('the second value must be the new value. Use clearValue to empty it.');
  }
  const type = column.getAttributeType();
  const read = READERS.get(type);
  if (!read || column.getName() === 'statecode') {
    throw new SettingError(`a rule cannot fill in the column "${column.getName()}".`);
  }
  return read(column, text, event);
}
