import { DialogOptions, SizeUnit } from '../core/dialog-options';
import { SettingError } from '../core/parameters';

function side(value: string, setting: string) {
  const match = /^(\d+)(px|%)$/.exec(value);
  const amount = Number(match?.[1]);
  if (!match || amount === 0 || (match[2] === '%' && amount > 100)) {
    throw new SettingError(
      `"${setting}" is not a size. Use for example "600px", "50%" or "600px x 400px".`,
    );
  }
  return { value: amount, unit: match[2] as SizeUnit };
}

/** Reads "600px" as a width and "600px x 400px" as width and height. Empty leaves it to the app. */
export function dialogSize(setting: string): Pick<DialogOptions, 'width' | 'height'> {
  if (!setting) {
    return {};
  }
  const [width, height, ...rest] = setting.toLowerCase().split(/\s*x\s*(?=\d)/);
  if (rest.length > 0) {
    side('', setting);
  }
  return {
    width: side(width, setting),
    ...(height && { height: side(height, setting) }),
  };
}
