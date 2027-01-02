import { HostForm } from '../core/host/host-form';
import { SettingError } from '../core/parameters';
import { ownLanguage } from '../core/languages';
import { languages, split } from './block-text';
import { findColumn, labelOf, valueText } from './column-text';

export interface FigureSettings {
  column: string;
  /** A short explanation below the value. */
  note: string;
}

/** Reads "contoso_revenue: This year | contoso_orders [1043] Dit jaar". */
export function readKeyFigures(data: string, language: string): FigureSettings[] {
  const [main, ...others] = languages(data);
  const translated = new Map(split(ownLanguage(others, language) ?? '').entries());
  return split(main).map((text, index) => {
    const [column = '', ...note] = text.split(':');
    if (!/^\w+$/.test(column.trim())) {
      throw new SettingError(
        `"${text}" must start with the logical name of a column. For example: contoso_revenue: This year | contoso_orders`,
      );
    }
    return {
      column: column.trim(),
      note: translated.get(index) || note.join(':').trim(),
    };
  });
}

export interface KeyFigure {
  name: string;
  value: string;
  note: string;
}

export const keyFigures = (form: HostForm, settings: FigureSettings[]): KeyFigure[] =>
  settings.map(({ column: name, note }) => {
    const column = findColumn(form, name);
    return { name: labelOf(column), value: valueText(column), note };
  });
