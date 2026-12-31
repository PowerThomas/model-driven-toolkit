import { SettingError } from '../parameters';

interface FormWithSections<TSection> {
  ui: { tabs: { get(): { sections: { get(): TSection[] } }[] } };
}

export const listOf = (items: { getName(): string }[]) =>
  items.map((item) => `"${item.getName()}"`).join(', ');

export function findSection<TSection extends { getName(): string }>(
  form: FormWithSections<TSection>,
  name: string | undefined,
): TSection {
  const sections = form.ui.tabs.get().flatMap((tab) => tab.sections.get());
  const found: readonly (TSection | undefined)[] = sections.filter(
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
