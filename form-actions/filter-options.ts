import { choiceNumbers, selectedNumbers } from '../core/form/choice-column';
import { FormEvent, FormField, FormOption } from '../core/form/form';
import { tableColumn } from '../core/host/platform-access';
import { SettingError, withoutNote } from '../core/parameters';
import { columnOf } from './column';
import { condition } from './condition';
import { findFields } from './places';
import { requireOnLoad, startRule } from './rule';

type OptionField = FormField &
  Required<Pick<FormField, 'getOptions' | 'addOption' | 'removeOption'>>;

interface Filter {
  options: FormOption[];
  /** The options that each rule allows now. An option stays when every rule allows it. */
  rules: Map<object, Set<number>>;
  /** Options that the maker has hidden. An option that is added again would be visible. */
  hidden: Set<number>;
}

const filters = new WeakMap<FormField, Filter>();

const isOptionField = (field: FormField): field is OptionField =>
  field.getOptions !== undefined &&
  field.addOption !== undefined &&
  field.removeOption !== undefined;

function filterOf(field: OptionField): Filter {
  const filter = filters.get(field) ?? {
    options: field.getOptions(),
    rules: new Map(),
    hidden: new Set(),
  };
  filters.set(field, filter);
  return filter;
}

/** The current choice always stays. Without its option the field looks empty, but still has a value. */
function show(field: OptionField, selected: readonly number[]): void {
  const { options, rules, hidden } = filterOf(field);
  const isShown = ({ text, value }: FormOption) =>
    text === '' ||
    selected.includes(value) ||
    (!hidden.has(value) && [...rules.values()].every((allowed) => allowed.has(value)));
  const now = new Set(field.getOptions().map((option) => option.value));
  options
    .filter((option) => !isShown(option) && now.has(option.value))
    .forEach((option) => {
      field.removeOption(option.value);
    });
  options.filter(isShown).forEach((option, index) => {
    if (!now.has(option.value)) {
      field.addOption(option, index);
    }
  });
}

async function findHidden(fields: OptionField[], table: string, column: string): Promise<void> {
  const found = await tableColumn(table, column);
  const hidden = (found?.attributeDescriptor?.OptionSet ?? []).filter((option) => option.IsHidden);
  fields.forEach((field) => {
    hidden.forEach((option) => filterOf(field).hidden.add(option.Value));
  });
}

/** Offers only some options of a choice when another column has one of the values. */
export function filterOptionsWhen(event: FormEvent, ...parameters: unknown[]): void {
  const [name, optionText = '', columnName, ...values] = parameters.map(withoutNote);
  startRule('filterOptionsWhen', event, (form) => {
    requireOnLoad(event);
    const fields = findFields(form, name).filter(isOptionField);
    const target = columnOf(form, name.replace(/^.*\//, ''), 'first');
    if (fields.length === 0) {
      throw new SettingError(`"${name}" is not the field of a choice or choices column.`);
    }
    const allowed = choiceNumbers(target, optionText.split(/\s*,\s*/));
    const { column, isMet } = condition(form, columnName, values, 'third');
    const rule = {};
    void findHidden(fields, form.data.entity.getEntityName(), target.getName());
    return {
      apply: () => {
        fields.forEach((field) => {
          const { rules } = filterOf(field);
          if (isMet()) {
            rules.set(rule, allowed);
          } else {
            rules.delete(rule);
          }
          show(field, selectedNumbers(target));
        });
      },
      follow: (run) => {
        column.addOnChange(run);
        target.addOnChange(run);
      },
    };
  });
}
