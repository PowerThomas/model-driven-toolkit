import { contrastWithWhite, isHexColor, READABLE } from '../../core/color';

export interface Option {
  value: number;
  label: string;
  /** The background when the option is selected. */
  color?: string;
}

interface PlatformOption {
  Value: number;
  Label: string;
  Color?: string;
  IsHidden?: boolean;
}

/** The part of the property that the control uses. */
export interface ChoiceProperty {
  raw: number | number[] | null | undefined;
  type?: string;
  security?: { readable: boolean; editable: boolean };
  attributes?: { Options?: PlatformOption[]; Type?: string; RequiredLevel?: number };
}

export const readSelection = (raw: ChoiceProperty['raw']): number[] => {
  if (Array.isArray(raw)) {
    return raw;
  }
  return typeof raw === 'number' ? [raw] : [];
};

/** A form leaves the type of the property empty and gives the type of the column instead. */
export const isMultipleChoice = ({ raw, type, attributes }: ChoiceProperty): boolean =>
  Array.isArray(raw) ||
  type === 'MultiSelectOptionSet' ||
  attributes?.Type?.toLowerCase() === 'multiselectpicklist';

/** The options in the order of the column. A hidden option only shows when it is the current value. */
export const readOptions = ({ raw, attributes }: ChoiceProperty, withColors: boolean): Option[] =>
  (attributes?.Options ?? [])
    .filter(({ Label, Value, IsHidden }) =>
      IsHidden ? readSelection(raw).includes(Value) : Label !== '' && Value !== -1,
    )
    .map(({ Value, Label, Color }) => ({
      value: Value,
      label: Label,
      ...(withColors && isHexColor(Color) && { color: Color }),
    }));

/** A form loses the color of an option that a script removes and adds again, so it is remembered. */
export const withKnownColors = (options: readonly Option[], known: Map<number, string>): Option[] =>
  options.map((option) => {
    const color = option.color ?? known.get(option.value);
    if (color === undefined) {
      return option;
    }
    known.set(option.value, color);
    return { ...option, color };
  });

/** The selection after a click. A single choice can only be emptied when the column is optional. */
export function select(
  selection: readonly number[],
  value: number,
  { isMultiple, isRequired }: { isMultiple: boolean; isRequired: boolean },
): number[] {
  const isSelected = selection.includes(value);
  if (isMultiple) {
    return isSelected ? selection.filter((other) => other !== value) : [...selection, value];
  }
  return isSelected && !isRequired ? [] : [value];
}

/** Dark text on a light color, and white text on a dark one. */
export const textOn = (color: string): string =>
  contrastWithWhite(color) >= READABLE ? '#ffffff' : '#242424';

/** Room for the icon and the space around the text of a button. */
const AROUND_TEXT = '56px';

/** As many equal columns as fit the longest text. More options continue on the next row. */
export const equalColumns = (options: readonly Option[]): string => {
  const longest = Math.max(...options.map((option) => option.label.length), 0);
  return `repeat(auto-fit, minmax(min(100%, calc(${String(longest)}ch + ${AROUND_TEXT})), 1fr))`;
};
