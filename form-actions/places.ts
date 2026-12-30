import { SettingError } from '../core/parameters';
import { FormContext, FormField, FormSection, FormTab } from '../core/form/form';
import { columnOf } from './column';

const listOf = (items: { getName(): string }[]) =>
  items.map((item) => `"${item.getName()}"`).join(', ');

export function findTab(form: FormContext, name: string | undefined): FormTab {
  const tabs = form.ui.tabs.get();
  const tab = tabs.find((candidate) => candidate.getName() === name);
  if (!tab) {
    throw new SettingError(
      `there is no tab with the name "${name ?? ''}". The tabs on this form are ${listOf(tabs)}.`,
    );
  }
  return tab;
}

export function findSection(form: FormContext, name: string | undefined): FormSection {
  const sections = form.ui.tabs.get().flatMap((tab) => tab.sections.get());
  const found: readonly (FormSection | undefined)[] = sections.filter(
    (candidate) => candidate.getName() === name,
  );
  const [section, second] = found;
  if (!section) {
    throw new SettingError(
      `there is no section with the name "${name ?? ''}". The sections on this form are ${listOf(sections)}.`,
    );
  }
  if (second) {
    throw new SettingError(
      `there is more than one section with the name "${name ?? ''}". Give every section its own name.`,
    );
  }
  return section;
}

const HEADER = 'header';

const isIn = (field: FormField, place: string) =>
  field.getName().startsWith('header_') ? place === HEADER : field.getParent()?.getName() === place;

/** "contoso_type" is every field of the column. "sec_order/contoso_type" is only the one in that section. */
export function findFields(form: FormContext, name: string | undefined): FormField[] {
  const parts: readonly (string | undefined)[] = (name ?? '').split('/').reverse();
  const [columnName, place] = parts;
  const fields = columnOf(form, columnName, 'first').controls.get();
  if (place === undefined) {
    return fields;
  }
  if (place !== HEADER) {
    findSection(form, place);
  }
  const found = fields.filter((field) => isIn(field, place));
  if (found.length === 0) {
    throw new SettingError(`the column "${columnName ?? ''}" has no field in "${place}".`);
  }
  return found;
}

/** Only fields of a column. A subgrid or web resource in the section has nothing to lock. */
export const fieldsIn = (section: FormSection) =>
  section.controls.get().filter((control): control is FormField => 'getAttribute' in control);
