import { dayFor } from '../core/day';
import { choiceNumbers } from '../core/form/choice-column';
import { EditableColumn } from '../core/form/form';
import { RowValue } from '../core/host/platform-access';
import { SettingError } from '../core/parameters';
import { fittingNumber, fittingText } from './value';

interface Kind {
  name: string;
  /** The names that a table uses for the types that fit. */
  sources: readonly string[];
  read: (target: EditableColumn, row: RowValue) => unknown;
}

const textOf = (value: unknown) =>
  typeof value === 'string' || typeof value === 'number' ? String(value) : '';

const TEXT: Kind = {
  name: 'text',
  sources: ['string', 'memo'],
  read: (target, { value }) => fittingText(target, textOf(value)),
};

const NUMBER: Kind = {
  name: 'number',
  sources: ['integer', 'bigint', 'decimal', 'double', 'money'],
  read: (target, { value }) => fittingNumber(target, Number(value)),
};

const choicesIn = (target: EditableColumn, value: unknown) => [
  ...choiceNumbers(target, textOf(value).split(',')),
];

const KINDS = new Map<string, Kind>([
  ['string', TEXT],
  ['memo', TEXT],
  ['integer', NUMBER],
  ['decimal', NUMBER],
  ['double', NUMBER],
  ['money', NUMBER],
  [
    'optionset',
    {
      name: 'choice',
      sources: ['picklist', 'state', 'status'],
      read: (target, { value }) => choicesIn(target, value)[0],
    },
  ],
  [
    'multiselectoptionset',
    {
      name: 'choices',
      sources: ['multiselectpicklist'],
      read: (target, { value }) => choicesIn(target, value),
    },
  ],
  ['boolean', { name: 'yes/no', sources: ['boolean'], read: (_target, { value }) => value }],
  [
    'datetime',
    {
      name: 'date',
      sources: ['datetime'],
      // A date without a time is the same day everywhere, so it is not a moment in UTC.
      read: (_target, { value }) => dayFor(textOf(value)) ?? new Date(textOf(value)),
    },
  ],
  [
    'lookup',
    {
      name: 'lookup',
      sources: ['lookup', 'customer', 'owner'],
      read: (target, { value, name, table }) => {
        const tables = target.controls.get().flatMap((field) => field.getEntityTypes?.() ?? []);
        if (typeof table !== 'string' || !tables.includes(table)) {
          throw new SettingError(
            `the lookup "${target.getName()}" on this form cannot have a row of the table "${textOf(table)}".`,
          );
        }
        return [{ id: value, name: textOf(name), entityType: table }];
      },
    },
  ],
]);

/** Reads the value of a row for a column on the form. Both must have the same type. */
export function rowReader(
  target: EditableColumn,
): (source: string, type: string | undefined, row: RowValue) => unknown {
  const kind = KINDS.get(target.getAttributeType());
  if (!kind || target.getName() === 'statecode') {
    throw new SettingError(`a rule cannot fill in the column "${target.getName()}".`);
  }
  return (source, type, row) => {
    if (type !== undefined && !kind.sources.includes(type.toLowerCase())) {
      throw new SettingError(
        `the column "${source}" is not a ${kind.name} column, but "${target.getName()}" on this form is. They must have the same type.`,
      );
    }
    return row.value === null ? null : kind.read(target, row);
  };
}
