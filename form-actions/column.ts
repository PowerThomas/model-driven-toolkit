import { SettingError } from '../core/parameters';
import { EditableColumn, FormContext } from '../core/form/form';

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
    if (value instanceof Date) {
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

/** A script that sets a value does not start On Change by itself, so other rules would miss it. */
export function changeValue(column: EditableColumn, value: unknown): void {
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
