import { positive, text, TextInput } from './inputs';
import { invalid } from './operation-error';

export type SizeUnit = 'px' | '%';

export interface DialogOptions {
  target: 2;
  position: 1 | 2;
  title?: string;
  width?: { value: number; unit: SizeUnit };
  height?: { value: number; unit: SizeUnit };
}

export interface DialogFields {
  openAs: 'center' | 'side';
  title: TextInput;
  width: number | null;
  widthUnit: SizeUnit;
  height: number | null;
  heightUnit: SizeUnit;
}

function size(value: number | null, unit: SizeUnit, property: string) {
  const amount = positive(value, property);
  if (amount && unit === '%' && amount > 100) {
    throw invalid(`${property} cannot be more than 100%.`);
  }
  return amount && { value: amount, unit };
}

export function buildDialogOptions(fields: DialogFields): DialogOptions {
  const title = text(fields.title);
  const width = size(fields.width, fields.widthUnit, 'DialogWidth');
  const height = size(fields.height, fields.heightUnit, 'DialogHeight');
  return {
    target: 2,
    position: fields.openAs === 'side' ? 2 : 1,
    ...(title && { title }),
    ...(width && { width }),
    ...(height && { height }),
  };
}
