import { FormEvent } from '../core/form/form';
import { rowValue, tableColumn } from '../core/host/platform-access';
import { existingColumn, lookupTarget, LookupTarget } from '../core/lookup-filter';
import { SettingError, withoutNote } from '../core/parameters';
import { changeValues, columnOf } from './column';
import { rowReader } from './row-value';
import { isChange, runOnce, showMistake, stopOnSave, withMessage } from './rule';

interface Row {
  id: string;
  entityType: string;
}

const isRow = (value: unknown): value is Row =>
  typeof value === 'object' && value !== null && 'id' in value && 'entityType' in value;

const rowIn = (value: unknown): Row | undefined =>
  Array.isArray(value) ? value.find(isRow) : undefined;

const LOOKUPS = new Set(['lookup', 'customer', 'owner']);

/** The value of the chosen row, in the type of the column on the form. */
async function copied(
  { table, column }: LookupTarget,
  { id }: Row,
  read: ReturnType<typeof rowReader>,
): Promise<unknown> {
  const source = `${table}.${column}`;
  const found = await tableColumn(table, column);
  const type = found === undefined ? undefined : existingColumn(source, found).AttributeTypeName;
  const name = type && LOOKUPS.has(type.toLowerCase()) ? `_${column}_value` : column;
  return read(source, type, await rowValue(table, id.replace(/[{}]/g, ''), name));
}

const asMistake = (table: string, error: unknown) =>
  error instanceof SettingError
    ? error
    : new SettingError(
        `the chosen row could not be read. Check that the user may read the table "${table}". ${error instanceof Error ? error.message : ''}`,
      );

/** Fills in a column with a value of the row that the user chose in a lookup. */
export function copyFromLookup(event: FormEvent, ...parameters: unknown[]): void {
  const [lookupName, sourceName, targetName] = parameters.map(withoutNote);
  const action = 'copyFromLookup';
  runOnce(action, event, (form) => {
    stopOnSave(event);
    const lookup = columnOf(form, lookupName, 'first');
    const tables = lookup.controls.get().flatMap((field) => field.getEntityTypes?.() ?? []);
    if (tables.length === 0) {
      throw new SettingError(`the column "${lookupName}" is not a lookup column.`);
    }
    const source = lookupTarget([...new Set(tables)], sourceName);
    const target = columnOf(form, targetName, 'third');
    const read = rowReader(target);
    const chosen = () => rowIn(lookup.getValue());
    const fill = (value: unknown) => {
      withMessage(action, form, () => {
        changeValues(form, [target], value);
      });
    };
    return () => {
      const row = chosen();
      if (row?.entityType === source.table) {
        void copied(source, row, read).then(
          (value) => {
            // The user can choose another row while this one is still loading.
            if (chosen()?.id === row.id) {
              fill(value);
            }
          },
          (error: unknown) => {
            showMistake(action, form, asMistake(source.table, error));
          },
        );
      } else if (isChange(event)) {
        // On Load nobody chose anything, so a default value stays.
        fill(null);
      }
    };
  });
}
