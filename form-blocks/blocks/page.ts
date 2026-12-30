// What every block needs from the page and the form around it.
import { HostForm } from '../../core/host/host-form';
import { surroundingForm, surroundingSettings } from '../../core/host/platform-access';
import { readTheme } from '../theme';

/** In milliseconds. A form is usually there at once, but the first one of the day can take long. */
const LOOKS = [
  { wait: 100, times: 30 },
  { wait: 500, times: 114 },
];

const pause = (wait: number) => new Promise((resolve) => setTimeout(resolve, wait));

const values = new Map(
  [...new URLSearchParams(location.search)].map(([name, value]) => [name.toLowerCase(), value]),
);

/** A parameter that the form gives to the web resource. */
export const parameter = (name: string): string => values.get(name) ?? '';

/** Draws a Fluent icon. The text next to it has the meaning, so a screen reader skips it. */
export function icon(source: string): Element {
  const picture = new DOMParser().parseFromString(source, 'image/svg+xml').documentElement;
  picture.setAttribute('aria-hidden', 'true');
  return document.importNode(picture, true);
}

export const messageOf = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

/** The language of the user, as a number such as 1033. */
export const language = (): string =>
  String(surroundingSettings()?.userSettings.languageId ?? parameter('userlcid'));

/**
 * The form around the block. It can be ready later than the block, so this looks for one minute.
 * After three seconds it also calls whenLate, and then it looks less often.
 */
export async function formAround(whenLate?: () => void): Promise<HostForm | undefined> {
  const table = parameter('typename');
  for (const [phase, { wait, times }] of LOOKS.entries()) {
    if (phase > 0) {
      whenLate?.();
    }
    for (let attempt = 0; attempt < times; attempt++) {
      const form = surroundingForm();
      if (form && (!table || form.data.entity.getEntityName() === table)) {
        return form;
      }
      await pause(wait);
    }
  }
  return undefined;
}

/** Some moments after opening, in milliseconds. */
const CHECKS = [1000, 3000, 8000];

/**
 * Updates the block now, and every time the form loads. The first time that a table opens, the form
 * can get its values without telling the block. So the block also looks a few times after opening.
 * After that it only listens, because looking all the time costs performance.
 */
export function followForm(form: HostForm, update: () => void): void {
  update();
  form.data.addOnLoad(update);
  for (const moment of CHECKS) {
    setTimeout(update, moment);
  }
}

/** The form hides the block, so the empty space disappears too. */
export async function hideBlock(form: HostForm): Promise<void> {
  for (const item of form.getControl()) {
    if (item.getControlType() === 'webresource' && (await item.getContentWindow?.()) === window) {
      item.setVisible(false);
    }
  }
}

/** Uses the color and font of the custom theme of the app, when there is one. */
export async function applyTheme(): Promise<void> {
  const settings = surroundingSettings();
  const setting = settings?.getCurrentAppSetting('CustomThemeDefinition');
  const name = typeof setting === 'string' ? setting.replace(/"/g, '').trim() : '';
  if (!settings || !name) {
    return;
  }
  try {
    const response = await fetch(settings.getWebResourceUrl(name));
    const { brand, font } = response.ok ? readTheme(await response.text()) : {};
    const { style } = document.documentElement;
    if (brand) {
      style.setProperty('--brand', brand);
    }
    if (font) {
      style.setProperty('--font', font);
    }
  } catch {
    // Without the theme the block keeps the standard colors.
  }
}
