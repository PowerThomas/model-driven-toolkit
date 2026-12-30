import { FormContext, FormEvent, FormField } from '../core/form/form';
import { TableColumn, tableColumn } from '../core/host/platform-access';
import { checkValue, conditionFor, kindInTable, kindOf, lookupTarget } from '../core/lookup-filter';
import { SettingError, withoutNote } from '../core/parameters';
import { columnOf } from './column';
import { condition } from './condition';
import { findFields } from './places';
import { requireOnLoad, startRule, withMessage } from './rule';

type LookupField = FormField &
  Required<Pick<FormField, 'getEntityTypes' | 'addPreSearch' | 'addCustomFilter'>>;

const isLookup = (field: FormField): field is LookupField =>
  field.getEntityTypes !== undefined &&
  field.addPreSearch !== undefined &&
  field.addCustomFilter !== undefined;

const COMPARE = 'compare it with a lookup on the form with filterLookupBy';

interface LookupFilter {
  action: string;
  form: FormContext;
  name: string | undefined;
  columnName: string | undefined;
  /** Throws when the column in the table of the lookup does not fit the settings. */
  check: (name: string, column: TableColumn | null) => void;
  valuesNow: () => string[];
}

/** A mistake shows a message on the form, and the lookup then works without the filter. */
async function isRight({ action, form, name, check }: LookupFilter, table: string, column: string) {
  const found = await tableColumn(table, column);
  let isChecked = found === undefined;
  withMessage(`${action} for "${name ?? ''}"`, form, () => {
    if (found !== undefined) {
      check(`${table}.${column}`, found);
      isChecked = true;
    }
  });
  return isChecked;
}

/** Adds the filter at every search, with the values of that moment. No values means no filter. */
function filterFields(filter: LookupFilter): void {
  const { form, name, columnName, valuesNow } = filter;
  const fields = findFields(form, name).filter(isLookup);
  if (fields.length === 0) {
    throw new SettingError(`"${name ?? ''}" is not the field of a lookup column.`);
  }
  const targets = fields.map((field) => ({
    field,
    ...lookupTarget(field.getEntityTypes(), columnName),
  }));
  let isOn = true;
  void isRight(filter, targets[0].table, targets[0].column).then((result) => {
    isOn = result;
  });
  targets.forEach(({ field, table, column }) => {
    field.addPreSearch(() => {
      const conditions = valuesNow().map((value) => conditionFor(column, value));
      if (isOn && conditions.length > 0) {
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
      filterFields({
        action: 'filterLookupWhen',
        form,
        name,
        columnName,
        check: (target, found) => {
          allowed.forEach((value) => {
            checkValue(target, value, found, COMPARE);
          });
        },
        valuesNow: () => (isMet() ? allowed : []),
      });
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
  const isFilled = typeof value === 'number' || (typeof value === 'string' && value !== '');
  return isFilled ? [String(value)] : [];
}

/** Offers only rows in a lookup that have the same value as a column on the form. */
export function filterLookupBy(event: FormEvent, ...parameters: unknown[]): void {
  const [name, columnName, formColumnName] = parameters.map(withoutNote);
  startRule('filterLookupBy', event, (form) => {
    requireOnLoad(event);
    const column = columnOf(form, formColumnName, 'third');
    const formKind = kindOf(column.getAttributeType());
    if (!formKind) {
      throw new SettingError(
        `the column "${formColumnName}" has a type that does not work here. Use a choice, yes/no, lookup, text or number column.`,
      );
    }
    return onSearch(() => {
      filterFields({
        action: 'filterLookupBy',
        form,
        name,
        columnName,
        check: (target, found) => {
          const kind = kindInTable(target, found);
          if (kind !== formKind) {
            throw new SettingError(
              `the column "${target}" is a ${kind} column, and "${formColumnName}" on this form is a ${formKind} column. They must have the same type.`,
            );
          }
        },
        valuesNow: () => textOf(column.getValue()),
      });
    });
  });
}
