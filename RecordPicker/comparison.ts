// What a maker can write between a column and a value, and what it means for every type of column.
import { addDays, dayFor } from '../core/day';
import { TableColumn } from '../core/host/platform-access';
import {
  checkOption,
  checkValue,
  conditionFor,
  conditionXml,
  existingColumn,
  Kind,
  kindOf,
} from '../core/lookup-filter';
import { SettingError } from '../core/parameters';

type PickerKind = Kind | 'date' | 'choices';

const SYMBOLS = ['>=', '<=', '<>', '=', '>', '<'];
const WORDS = ['starts with', 'contains'];
const WITHOUT_VALUE = ['is empty', 'is not empty'];

export const COMPARISONS = '=, <>, >, >=, <, <=, contains, starts with, is empty and is not empty';

/** Splits "contains Contoso" into the comparison and the text after it. */
export function readComparison(text: string): { comparison: string; value: string } | undefined {
  const plain = text.toLowerCase().replace(/\s+/g, ' ');
  if (WITHOUT_VALUE.includes(plain)) {
    return { comparison: plain, value: '' };
  }
  const comparison =
    SYMBOLS.find((symbol) => text.startsWith(symbol)) ??
    WORDS.find((word) => `${text.toLowerCase()} `.startsWith(`${word} `));
  return comparison ? { comparison, value: text.slice(comparison.length) } : undefined;
}

export const needsValue = (comparison: string): boolean => !WITHOUT_VALUE.includes(comparison);

const ORDERED = ['=', '<>', '>', '>=', '<', '<='];
const EQUAL = ['=', '<>'];
const ALLOWED = new Map<PickerKind, string[]>([
  ['text', ['=', '<>', 'contains', 'starts with']],
  ['number', ORDERED],
  ['date', ORDERED],
]);

function kindFor(name: string, column: TableColumn): PickerKind {
  const type = column.AttributeTypeName.toLowerCase();
  if (type === 'datetime') {
    return 'date';
  }
  const kind = type === 'multiselectpicklist' ? 'choices' : kindOf(type);
  if (!kind) {
    throw new SettingError(`the column "${name}" has a type that a filter cannot use.`);
  }
  return kind;
}

function checkComparison(name: string, kind: PickerKind, comparison: string, count: number): void {
  const allowed = ALLOWED.get(kind) ?? EQUAL;
  if (!allowed.includes(comparison)) {
    throw new SettingError(
      `"${comparison}" does not work for the ${kind} column "${name}". Use ${allowed.join(', ')}, is empty or is not empty.`,
    );
  }
  if (count > 1 && /^[<>]=?$/.test(comparison)) {
    throw new SettingError(`"${comparison}" needs one value.`);
  }
}

const OPERATORS = new Map([
  ['=', 'eq'],
  ['<>', 'ne'],
  ['>', 'gt'],
  ['>=', 'ge'],
  ['<', 'lt'],
  ['<=', 'le'],
]);

/** Without the brackets, Dataverse reads these characters as "any text" or "any character". */
const literal = (text: string) => text.replace(/[[%_]/g, '[$&]');

function textXml(column: string, comparison: string, value: string): string {
  if (comparison === 'contains') {
    return conditionXml(column, 'like', `%${literal(value)}%`);
  }
  return comparison === 'starts with'
    ? conditionXml(column, 'like', `${literal(value)}%`)
    : conditionXml(column, OPERATORS.get(comparison) ?? 'eq', value);
}

function numberXml(name: string, column: string, comparison: string, value: string): string {
  if (!/^-?[\d.]+$/.test(value) || Number.isNaN(Number(value))) {
    throw new SettingError(
      `"${value}" is not a number for the column "${name}". Write 1250.50 with a point. In Power Fx: Text(value, "0.00", "en-US").`,
    );
  }
  return conditionXml(column, OPERATORS.get(comparison) ?? 'eq', value);
}

const twoDigits = (value: number) => String(value).padStart(2, '0');

const isoDay = (day: Date) =>
  `${String(day.getFullYear())}-${twoDigits(day.getMonth() + 1)}-${twoDigits(day.getDate())}`;

/** Compares whole days, so the time of a record never matters. */
function dateXml(name: string, column: string, comparison: string, value: string): string {
  const day = dayFor(value);
  if (!day) {
    throw new SettingError(
      `"${value}" is not a date for the column "${name}". Write today, today + 7 or 2027-01-31. In Power Fx: Text(value, "yyyy-mm-dd").`,
    );
  }
  const before = conditionXml(column, 'on-or-before', isoDay(addDays(day, -1)));
  const after = conditionXml(column, 'on-or-after', isoDay(addDays(day, 1)));
  const conditions = new Map([
    ['=', conditionXml(column, 'on', isoDay(day))],
    // FetchXML has no "not on". An empty date is also another date, as with the other types.
    ['<>', `<filter type="or">${before}${after}${conditionXml(column, 'null')}</filter>`],
    ['>', after],
    ['>=', conditionXml(column, 'on-or-after', isoDay(day))],
    ['<', before],
    ['<=', conditionXml(column, 'on-or-before', isoDay(day))],
  ]);
  return conditions.get(comparison) ?? '';
}

function choicesXml(column: string, comparison: string, values: readonly string[]): string {
  const operator = comparison === '=' ? 'contain-values' : 'not-contain-values';
  const numbers = values.map((value) => `<value>${value}</value>`).join('');
  return `<condition attribute="${column}" operator="${operator}">${numbers}</condition>`;
}

export interface Comparison {
  column: string;
  comparison: string;
  values: readonly string[];
}

function valueXml(
  kind: PickerKind,
  name: string,
  found: TableColumn,
  { column, comparison }: Comparison,
  value: string,
): string {
  switch (kind) {
    case 'text':
      return textXml(column, comparison, value);
    case 'number':
      return numberXml(name, column, comparison, value);
    case 'date':
      return dateXml(name, column, comparison, value);
    default:
      checkValue(name, value, found, 'the ID of a row, for example from Power Fx');
      return conditionFor(column, value, comparison === '=' ? 'eq' : 'ne');
  }
}

/**
 * The FetchXML of one line. It checks everything first: otherwise the user only sees
 * "Query Builder Error" in the lookup window.
 */
export function comparisonXml(name: string, found: TableColumn | null, line: Comparison): string {
  const known = existingColumn(name, found);
  const { column, comparison, values } = line;
  if (!needsValue(comparison)) {
    return conditionXml(column, comparison === 'is empty' ? 'null' : 'not-null');
  }
  const kind = kindFor(name, known);
  checkComparison(name, kind, comparison, values.length);
  if (kind === 'choices') {
    values.forEach((value) => {
      checkOption(name, value, known.OptionSet);
    });
    return choicesXml(column, comparison, values);
  }
  const conditions = values.map((value) => valueXml(kind, name, known, line, value));
  return `<filter type="${comparison === '<>' ? 'and' : 'or'}">${conditions.join('')}</filter>`;
}
