// Filters for a lookup, in a form and in a custom page.
import { TableColumn } from './host/platform-access';
import { SettingError } from './parameters';

export type Kind = 'choice' | 'yes/no' | 'lookup' | 'text' | 'number';

/** The names that a table uses for the type of a column, and the names that a form uses. */
const KINDS = new Map<string, Kind>([
  ['picklist', 'choice'],
  ['state', 'choice'],
  ['status', 'choice'],
  ['optionset', 'choice'],
  ['multiselectoptionset', 'choice'],
  ['boolean', 'yes/no'],
  ['lookup', 'lookup'],
  ['customer', 'lookup'],
  ['owner', 'lookup'],
  ['uniqueidentifier', 'lookup'],
  ['string', 'text'],
  ['memo', 'text'],
  ['integer', 'number'],
  ['bigint', 'number'],
  ['decimal', 'number'],
  ['double', 'number'],
  ['money', 'number'],
]);

export const kindOf = (type: string) => KINDS.get(type.toLowerCase());

/** The name is the column of the table that the lookup shows, as "contact.contoso_role". */
export function existingColumn(name: string, column: TableColumn | null): TableColumn {
  if (column === null) {
    const [table, columnName] = name.split('.');
    throw new SettingError(
      `the table "${table}" has no column "${columnName}". Look up the logical name of the column in the table "${table}".`,
    );
  }
  return column;
}

export function kindInTable(name: string, column: TableColumn | null): Kind {
  const kind = kindOf(existingColumn(name, column).AttributeTypeName);
  if (!kind) {
    throw new SettingError(
      `the column "${name}" has a type that does not work here. Use a choice, yes/no, lookup, text or number column.`,
    );
  }
  return kind;
}

export function checkOption(name: string, value: string, options: TableColumn['OptionSet']): void {
  const known = Object.values(options ?? {});
  if (known.length === 0 || known.some((option) => String(option.value) === value)) {
    return;
  }
  const list = known
    .slice(0, 5)
    .map((option) => `"${String(option.value)} // ${option.text}"`)
    .join(', ');
  throw new SettingError(
    `"${value}" is not a choice of the column "${name}". The choices are ${list}${known.length > 5 ? ' and more' : ''}.`,
  );
}

const ROW_ID = /^\{?[0-9a-f-]{36}\}?$/i;

/**
 * Checks one value from the settings. Without this, the user gets "Query Builder Error" in the lookup.
 * The hint tells how to use a value that only exists while the user works.
 */
export function checkValue(
  name: string,
  value: string,
  column: TableColumn | null,
  hint: string,
): void {
  const kind = kindInTable(name, column);
  if (kind === 'lookup') {
    if (value !== 'me' && !ROW_ID.test(value)) {
      throw new SettingError(
        `the column "${name}" needs the ID of a row, so "${value}" does not work. Use "me" for the current user, or ${hint}.`,
      );
    }
  } else if (kind === 'number' ? Number.isNaN(Number(value)) : value === 'me') {
    throw new SettingError(`"${value}" does not fit the ${kind} column "${name}".`);
  } else if (kind === 'choice' || kind === 'yes/no') {
    checkOption(name, value, column?.OptionSet);
  }
}

export interface LookupTarget {
  table: string;
  column: string;
}

/** "contoso_type", or "contact.contoso_type" for a lookup to more than one table. */
export function lookupTarget(tables: readonly string[], name = ''): LookupTarget {
  const [column, table = tables.length === 1 ? tables[0] : undefined] = name.split('.').reverse();
  if (table === undefined || !tables.includes(table)) {
    throw new SettingError(
      `write the table and the column with a point, for example "${tables[0]}.${column || 'name'}". The tables of this lookup are ${tables.join(', ')}.`,
    );
  }
  if (!/^\w+$/.test(column)) {
    throw new SettingError(
      `"${column}" is not the logical name of a column in the table ${table}.`,
    );
  }
  return { table, column };
}

const escaped = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

export const conditionXml = (column: string, operator: string, value?: string) =>
  `<condition attribute="${column}" operator="${operator}"${value === undefined ? '' : ` value="${escaped(value)}"`} />`;

export const conditionFor = (column: string, value: string, operator: 'eq' | 'ne' = 'eq') =>
  value === 'me'
    ? conditionXml(column, `${operator}-userid`)
    : conditionXml(column, operator, value);
