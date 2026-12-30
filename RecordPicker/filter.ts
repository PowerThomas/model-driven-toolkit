import { tableColumn } from '../core/host/platform-access';
import { LookupExtras } from '../core/host/platform';
import { TextInput } from '../core/inputs';
import { checkValue, conditionFor, LookupTarget, lookupTarget } from '../core/lookup-filter';
import { invalid, OperationError } from '../core/operation-error';
import { SettingError, withoutNote } from '../core/parameters';

export interface FilterLine extends LookupTarget {
  text: string;
  isExcluded: boolean;
  values: string[];
}

const HINT = 'the ID of a row, for example from Power Fx';

const mistake = (line: string, message: string): OperationError =>
  invalid(`Filter, "${line}": ${message}`);

/** Every mistake names the line, so the maker knows where to look. */
function withLine<T>(line: string, run: () => T): T {
  try {
    return run();
  } catch (error) {
    throw error instanceof SettingError ? mistake(line, error.message) : error;
  }
}

function readLine(line: string, tables: readonly string[]): FilterLine {
  const operator = /<>|=/.exec(line);
  if (!operator) {
    throw mistake(
      line,
      'write a column, = or <>, and a value. For example: statecode = 0 // Active',
    );
  }
  const name = line.slice(0, operator.index).trim();
  const values = line
    .slice(operator.index + operator[0].length)
    .split(';')
    .map((value) => value.trim())
    .filter(Boolean);
  const target = withLine(line, () => lookupTarget(tables, name));
  if (values.length === 0) {
    throw mistake(
      line,
      'the value is empty. Is that possible in your page? Then leave the line out with If and IsBlank.',
    );
  }
  return { ...target, text: line, isExcluded: operator[0] === '<>', values };
}

/** One condition on every line: "contact.parentcustomerid = <id>; <id> // Note". */
export function readFilter(filter: TextInput, tables: readonly string[]): FilterLine[] {
  return (filter ?? '')
    .split(/[\r\n]+/)
    .map(withoutNote)
    .filter(Boolean)
    .map((line) => readLine(line, tables));
}

async function checkLine({ table, column, text, values }: FilterLine): Promise<void> {
  const found = await tableColumn(table, column);
  // Undefined means that the app cannot tell. Then the lookup window decides.
  if (found !== undefined) {
    withLine(text, () => {
      values.forEach((value) => {
        checkValue(`${table}.${column}`, value, found, HINT);
      });
    });
  }
}

/** A row must fit every line, with one of the values of that line. */
function lineXml({ column, values, isExcluded }: FilterLine): string {
  const conditions = values.map((value) => conditionFor(column, value, isExcluded ? 'ne' : 'eq'));
  return `<filter type="${isExcluded ? 'and' : 'or'}">${conditions.join('')}</filter>`;
}

/** Checks the columns and values first. Otherwise the user only sees "Query Builder Error". */
export async function toFilters(
  lines: readonly FilterLine[],
): Promise<NonNullable<LookupExtras['filters']>> {
  await Promise.all(lines.map(checkLine));
  const tables = [...new Set(lines.map(({ table }) => table))];
  return tables.map((table) => {
    const xml = lines.filter((line) => line.table === table).map(lineXml);
    return { entityLogicalName: table, filterXml: `<filter type="and">${xml.join('')}</filter>` };
  });
}
