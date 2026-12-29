import { TableColumn } from '../core/host/platform-access';
import { SettingError } from '../core/parameters';

type Kind = 'choice' | 'yes/no' | 'lookup' | 'text' | 'number';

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
  ['string', 'text'],
  ['memo', 'text'],
  ['integer', 'number'],
  ['bigint', 'number'],
  ['decimal', 'number'],
  ['double', 'number'],
  ['money', 'number'],
]);

export const kindOf = (type: string) => KINDS.get(type.toLowerCase());

/** The column of the table that the lookup shows, as "contact.contoso_role". */
export function kindInTable(name: string, column: TableColumn | null): Kind {
  if (column === null) {
    const [table, columnName] = name.split('.');
    throw new SettingError(
      `the table "${table}" has no column "${columnName}". Look up the logical name of the column in that table, not in the table of this form.`,
    );
  }
  const kind = kindOf(column.AttributeTypeName);
  if (!kind) {
    throw new SettingError(
      `the column "${name}" has a type that does not work here. Use a choice, yes/no, lookup, text or number column.`,
    );
  }
  return kind;
}

function checkOption(name: string, value: string, options: TableColumn['OptionSet']): void {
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

/** Checks one value from the settings. Without this, the user gets "Query Builder Error" in the lookup. */
export function checkValue(name: string, value: string, column: TableColumn | null): void {
  const kind = kindInTable(name, column);
  if (kind === 'lookup') {
    if (value !== 'me' && !ROW_ID.test(value)) {
      throw new SettingError(
        `the column "${name}" is a lookup, so "${value}" does not work. Use "me" for the current user, or compare it with a lookup on the form with filterLookupBy.`,
      );
    }
  } else if (kind === 'number' ? Number.isNaN(Number(value)) : value === 'me') {
    throw new SettingError(`"${value}" does not fit the ${kind} column "${name}".`);
  } else if (kind === 'choice' || kind === 'yes/no') {
    checkOption(name, value, column?.OptionSet);
  }
}
