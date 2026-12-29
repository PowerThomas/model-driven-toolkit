import { FormContext, FormEvent, FormField } from '../core/form/form';
import { SettingError, withoutNote } from '../core/parameters';
import { columnOf } from './column';
import { condition } from './condition';
import { findFields } from './places';
import { requireOnLoad, startRule } from './rule';

type LookupField = FormField &
  Required<Pick<FormField, 'getEntityTypes' | 'addPreSearch' | 'addCustomFilter'>>;

const isLookup = (field: FormField): field is LookupField =>
  Boolean(field.getEntityTypes && field.addPreSearch && field.addCustomFilter);

/** "contoso_type", or "contact.contoso_type" for a lookup to more than one table. */
function targetOf(field: LookupField, name: string | undefined) {
  const tables = field.getEntityTypes();
  const [column, table = tables.length === 1 ? tables[0] : undefined] = (name ?? '')
    .split('.')
    .reverse();
  if (table === undefined || !tables.includes(table)) {
    throw new SettingError(
      `write the table and the column with a point, for example "${tables[0]}.${column || 'name'}". The tables of this lookup are ${tables.join(', ')}.`,
    );
  }
  if (!/^\w+$/.test(column)) {
    throw new SettingError(
      `the second value must be the logical name of a column in the table ${table}.`,
    );
  }
  return { table, column };
}

const escaped = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

const conditionFor = (column: string, value: string) =>
  value === 'me'
    ? `<condition attribute="${column}" operator="eq-userid" />`
    : `<condition attribute="${column}" operator="eq" value="${escaped(value)}" />`;

/** Adds the filter at every search, with the values of that moment. No values means no filter. */
function filterFields(
  form: FormContext,
  name: string | undefined,
  columnName: string | undefined,
  valuesNow: () => string[],
): void {
  const fields = findFields(form, name).filter(isLookup);
  if (fields.length === 0) {
    throw new SettingError(`"${name ?? ''}" is not the field of a lookup column.`);
  }
  const targets = fields.map((field) => ({ field, ...targetOf(field, columnName) }));
  targets.forEach(({ field, table, column }) => {
    field.addPreSearch(() => {
      const conditions = valuesNow().map((value) => conditionFor(column, value));
      if (conditions.length > 0) {
        field.addCustomFilter(`<filter type="or">${conditions.join('')}</filter>`, table);
      }
    });
  });
}

/** The filter is only read when the user searches, so there is nothing to follow. */
const onSearch = (follow: () => void) => ({ apply: () => undefined, follow });

/** Offers only rows with some values in a lookup, when a column on the form has one of the values. */
export function filterLookupWhen(event: FormEvent, ...parameters: unknown[]): void {
  const [name, columnName, valueText = '', whenName, ...values] = parameters.map(withoutNote);
  startRule('filterLookupWhen', event, (form) => {
    requireOnLoad(event);
    const { isMet } = condition(form, whenName, values, 'fourth');
    const allowed = valueText.split(/\s*,\s*/).filter(Boolean);
    if (allowed.length === 0) {
      throw new SettingError(
        'the third value must be one or more values, with a comma between them.',
      );
    }
    return onSearch(() => {
      filterFields(form, name, columnName, () => (isMet() ? allowed : []));
    });
  });
}

function textOf(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.map((item: unknown) =>
      typeof item === 'object' && item !== null && 'id' in item ? String(item.id) : String(item),
    );
  }
  if (typeof value === 'boolean') {
    return [value ? '1' : '0'];
  }
  return value === null || value === undefined || value === '' ? [] : [String(value)];
}

/** Offers only rows in a lookup that have the same value as a column on the form. */
export function filterLookupBy(event: FormEvent, ...parameters: unknown[]): void {
  const [name, columnName, formColumnName] = parameters.map(withoutNote);
  startRule('filterLookupBy', event, (form) => {
    requireOnLoad(event);
    const column = columnOf(form, formColumnName, 'third');
    if (column.getAttributeType() === 'datetime') {
      throw new SettingError(`the column "${formColumnName}" is a date. That does not work here.`);
    }
    return onSearch(() => {
      filterFields(form, name, columnName, () => textOf(column.getValue()));
    });
  });
}
