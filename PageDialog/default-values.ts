import { currentUser, recordName, TableColumn, tableColumn } from '../core/host/platform-access';
import { RecordReference } from '../core/host/platform';
import { dayFor } from '../core/day';
import { isGuid, plainId, TextInput } from '../core/inputs';
import { checkValue, existingColumn, kindOf } from '../core/lookup-filter';
import { invalid, OperationError } from '../core/operation-error';
import { SettingError, withoutNote } from '../core/parameters';

export interface DefaultLine {
  text: string;
  column: string;
  value: string;
}

/** What a form accepts for its columns. A lookup needs a column with "name" behind it as well. */
export type FormValues = Record<string, string | number | boolean | number[]>;

const mistake = (line: string, message: string): OperationError =>
  invalid(`DefaultValues, "${line}": ${message}`);

function readLine(text: string): DefaultLine {
  const [, column = '', value = ''] = /^([a-z0-9_]+)\s*=(.*)$/.exec(text) ?? [];
  if (!column) {
    throw mistake(
      text,
      'write the logical name of a column, "=" and a value. For example: contoso_type = 100000001 // Corporate',
    );
  }
  return { text, column, value: value.trim() };
}

/** One column on every line: "contoso_type = 100000001 // Corporate". A line without a value fills in nothing. */
export function readDefaults(values: TextInput): DefaultLine[] {
  return (values ?? '')
    .split(/[\r\n]+/)
    .map(withoutNote)
    .filter(Boolean)
    .map(readLine)
    .filter(({ value }) => value !== '');
}

/** The form shows "(No Name)" for a lookup without a name, so the name is looked up here. */
export async function reference(table: string, id: string): Promise<RecordReference> {
  const name = await recordName(table, id);
  if (name === undefined) {
    throw new SettingError(
      `there is no record with the ID "${id}" in the table "${table}", or this user may not read it.`,
    );
  }
  return { entityType: table, id: plainId(id), name };
}

/** For when the platform does not tell the tables. */
const USUAL_TABLES = new Map([
  ['customer', ['account', 'contact']],
  ['owner', ['systemuser', 'team']],
]);

const tablesOf = (column: TableColumn): readonly string[] =>
  column.Targets ??
  column.attributeDescriptor?.Targets ??
  USUAL_TABLES.get(column.AttributeTypeName) ??
  [];

/** "<ID>", "account: <ID>" for a lookup to more than one table, or "me". */
function readLookup(name: string, value: string, targets: readonly string[]) {
  const [id = '', table = targets.length === 1 ? targets[0] : ''] = value
    .split(':')
    .map((part) => part.trim())
    .reverse();
  const isKnown = targets.length === 0 ? table !== '' : targets.includes(table);
  if (!isKnown) {
    const [example = 'account'] = targets;
    throw new SettingError(
      `write the table in front of the ID for the column "${name}", for example "${example}: <ID>".${targets.length > 0 ? ` It can hold a record of ${targets.join(', ')}.` : ''}`,
    );
  }
  if (!isGuid(plainId(id))) {
    throw new SettingError(
      `the column "${name}" needs the ID of a record, so "${id}" does not work. Use "me" for the current user.`,
    );
  }
  return { table, id: plainId(id) };
}

async function lookupValues(line: DefaultLine, targets: readonly string[]): Promise<FormValues> {
  const { column, value } = line;
  const user = value === 'me' && targets.includes('systemuser') ? currentUser() : undefined;
  const { table, id } = readLookup(column, user ? `systemuser: ${user}` : value, targets);
  const record = await reference(table, id);
  return {
    [column]: record.id,
    [`${column}name`]: record.name ?? '',
    ...(targets.length !== 1 && { [`${column}type`]: table }),
  };
}

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const DATE_AND_TIME = /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}$/;

function dateValue(column: string, value: string): string {
  const [day = ''] = value.split(/[T ]/);
  if (!(DATE.test(value) || DATE_AND_TIME.test(value)) || !dayFor(day)) {
    throw new SettingError(
      `"${value}" is not a date for the column "${column}". Write 2027-01-31, or 2027-01-31 14:30 with a time.`,
    );
  }
  // A date without a time counts as UTC. West of Greenwich the form would then show the day before.
  return value.length === 10 ? `${value}T00:00:00` : value.replace(' ', 'T');
}

const YES_NO = new Map([
  ['1', true],
  ['true', true],
  ['0', false],
  ['false', false],
]);

function yesNo(column: string, value: string): boolean {
  const found = YES_NO.get(value.toLowerCase());
  if (found === undefined) {
    throw new SettingError(`"${value}" does not fit the yes/no column "${column}". Use 1 or 0.`);
  }
  return found;
}

function choices(name: string, value: string, column: TableColumn): number[] {
  return value
    .split(';')
    .map((item) => item.trim())
    .filter(Boolean)
    .map((item) => {
      checkValue(name, item, { ...column, AttributeTypeName: 'picklist' }, '');
      return Number(item);
    });
}

function plainValue({ column: name, value }: DefaultLine, column: TableColumn): FormValues {
  const kind = kindOf(column.AttributeTypeName);
  if (kind === 'yes/no') {
    return { [name]: yesNo(name, value) };
  }
  // Also refuses a type that a form cannot fill in.
  checkValue(name, value, column, '');
  return { [name]: kind === 'text' ? value : Number(value) };
}

async function formValues(
  table: string,
  line: DefaultLine,
  found: TableColumn | null,
): Promise<FormValues> {
  const { column: name, value } = line;
  const column = existingColumn(`${table}.${name}`, found);
  switch (column.AttributeTypeName) {
    case 'multiselectpicklist':
      return { [name]: choices(name, value, column) };
    case 'datetime':
      return { [name]: dateValue(name, value) };
    case 'lookup':
    case 'customer':
    case 'owner':
      return lookupValues(line, tablesOf(column));
    default:
      return plainValue(line, column);
  }
}

async function lineValues(table: string, line: DefaultLine): Promise<FormValues> {
  const found = await tableColumn(table, line.column);
  if (found === undefined) {
    throw mistake(
      line.text,
      `the app cannot read the columns of the table "${table}". Check TableName, or try again when you are online.`,
    );
  }
  try {
    return await formValues(table, line, found);
  } catch (error) {
    throw error instanceof SettingError ? mistake(line.text, error.message) : error;
  }
}

/** A form ignores a wrong column without a message, so every line is checked before it opens. */
export async function toFormValues(
  table: string,
  lines: readonly DefaultLine[],
): Promise<FormValues> {
  const values = await Promise.all(lines.map((line) => lineValues(table, line)));
  return Object.assign({}, ...values) as FormValues;
}
