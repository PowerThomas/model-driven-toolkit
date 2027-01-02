import { isDate } from '../core/day';
import { SettingError } from '../core/parameters';
import { EditableColumn, FormContext, NEW_RECORD } from '../core/form/form';

export function columnOf(
  form: FormContext,
  name: string | undefined,
  position: string,
): EditableColumn {
  if (!name) {
    throw new SettingError(`the ${position} value must be the logical name of a column.`);
  }
  const column = form.getAttribute(name);
  if (!column) {
    throw new SettingError(
      `the column "${name}" is not on this form. Check the logical name, or add the column. It may be hidden.`,
    );
  }
  return column;
}

/** The columns that a rule is changing now, to stop rules that keep starting each other. */
const changing = new Set<string>();

function sameValue(left: unknown, right: unknown): boolean {
  const comparable = (value: unknown): unknown => {
    if (isDate(value)) {
      return value.getTime();
    }
    if (Array.isArray(value)) {
      return value
        .map((item: unknown) =>
          typeof item === 'object' && item !== null && 'id' in item
            ? String(item.id).toLowerCase().replace(/[{}]/g, '')
            : String(item),
        )
        .sort((a, b) => a.localeCompare(b))
        .join();
    }
    return value ?? null;
  };
  return comparable(left) === comparable(right);
}

/** The permission that is missing, or undefined when the user may change the column. */
function missingPermission(column: EditableColumn, isNew: boolean): string | undefined {
  const { canCreate, canUpdate } = column.getUserPrivilege();
  if (isNew ? canCreate : canUpdate) {
    return undefined;
  }
  return isNew ? 'Create' : 'Update';
}

/** A column that the user may not read always looks empty, so there is no way to compare it. */
const hasValue = (column: EditableColumn, value: unknown): boolean =>
  column.getUserPrivilege().canRead && sameValue(column.getValue(), value);

/** A script that sets a value does not start On Change by itself, so other rules would miss it. */
function changeValue(column: EditableColumn, value: unknown): void {
  const name = column.getName();
  if (changing.has(name) || sameValue(column.getValue(), value)) {
    return;
  }
  changing.add(name);
  try {
    column.setValue(value);
    column.fireOnChange();
  } finally {
    changing.delete(name);
  }
}

/**
 * Changes the columns that this user may change. One value in a column that column security closes
 * would stop the user from saving the whole record, so that column is skipped with a message.
 */
export function changeValues(
  form: FormContext,
  columns: readonly EditableColumn[],
  value: unknown,
): void {
  const isNew = NEW_RECORD.has(form.ui.getFormType());
  const closed = new Map<string, string>();
  columns.forEach((column) => {
    const permission = missingPermission(column, isNew);
    if (!permission) {
      changeValue(column, value);
    } else if (!hasValue(column, value)) {
      closed.set(column.getName(), permission);
    }
  });
  const [permission] = closed.values();
  if (permission) {
    const names = [...closed.keys()].map((name) => `"${name}"`).join(', ');
    throw new SettingError(
      `column security does not let this user change ${names}, so it was skipped. Give the ${permission} permission in the column security profile, or fill in the column on the server.`,
    );
  }
}
