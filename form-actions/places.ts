import { SettingError } from '../core/parameters';
import { FormContext, FormField, FormSection, FormTab } from '../core/form/form';
import { findSection, listOf } from '../core/form/sections';
import { columnOf } from './column';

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
