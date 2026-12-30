import { tableColumn } from '../core/host/platform-access';
import { LookupExtras } from '../core/host/platform';
import { TextInput } from '../core/inputs';
import { LookupTarget, lookupTarget } from '../core/lookup-filter';
import { invalid, OperationError } from '../core/operation-error';
import { SettingError, withoutNote } from '../core/parameters';
import { Comparison, comparisonXml, COMPARISONS, needsValue, readComparison } from './comparison';

export interface FilterLine extends LookupTarget, Comparison {
  text: string;
}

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
  const [name] = /^[^\s=<>]*/.exec(line) ?? [''];
  const found = readComparison(line.slice(name.length).trim());
  if (!name || !found) {
    throw mistake(
      line,
      `write a column, a comparison and a value. For example: statecode = 0 // Active. The comparisons are ${COMPARISONS}.`,
    );
  }
  const { comparison, value } = found;
  const values = value
    .split(';')
    .map((item) => item.trim())
    .filter(Boolean);
  const target = withLine(line, () => lookupTarget(tables, name));
  if (values.length === 0 && needsValue(comparison)) {
    throw mistake(
      line,
      'the value is empty. Is that possible in your page? Then leave the line out with If and IsBlank. Do you want the empty records? Then write: is empty',
    );
  }
  return { ...target, text: line, comparison, values };
}

/** One condition on every line: "contact.parentcustomerid = <id>; <id> // Note". */
export function readFilter(filter: TextInput, tables: readonly string[]): FilterLine[] {
  return (filter ?? '')
    .split(/[\r\n]+/)
    .map(withoutNote)
    .filter(Boolean)
    .map((line) => readLine(line, tables));
}

async function lineXml(line: FilterLine): Promise<string> {
  const { table, column, text } = line;
  const found = await tableColumn(table, column);
  if (found === undefined) {
    throw mistake(
      text,
      `the app cannot read the columns of the table "${table}". Check the name in Tables, or try again when you are online.`,
    );
  }
  return withLine(text, () => comparisonXml(`${table}.${column}`, found, line));
}

/** A row must fit every line, with one of the values of that line. */
export async function toFilters(
  lines: readonly FilterLine[],
): Promise<NonNullable<LookupExtras['filters']>> {
  const parts = await Promise.all(
    lines.map(async (line) => ({ table: line.table, xml: await lineXml(line) })),
  );
  const tables = [...new Set(lines.map(({ table }) => table))];
  return tables.map((table) => {
    const xml = parts.filter((part) => part.table === table).map((part) => part.xml);
    return { entityLogicalName: table, filterXml: `<filter type="and">${xml.join('')}</filter>` };
  });
}
