// What every block needs from the page and the form around it.
import { HostForm, HostItem } from '../../core/host/host-form';
import { isOwnForm } from '../own-form';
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
 * The form around the block. It can be ready later than the block, so this looks for one minute,
 * less often after three seconds. In a side pane there is no way to reach the form.
 */
export async function formAround(): Promise<HostForm | undefined> {
  for (const { wait, times } of LOOKS) {
    for (let attempt = 0; attempt < times; attempt++) {
      const form = surroundingForm();
      if (form && isOwnForm(form, parameter('typename'), parameter('id'))) {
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
  window.addEventListener('pagehide', () => {
    form.data.removeOnLoad(update);
  });
  for (const moment of CHECKS) {
    setTimeout(update, moment);
  }
}

/** Also updates the block after every change of a column, when the rules on the form have run. */
export function followColumns(form: HostForm, update: () => void): void {
  const updateLater = () => {
    setTimeout(update);
  };
  const columns = form.getAttribute();
  for (const column of columns) {
    column.addOnChange(updateLater);
  }
  window.addEventListener('pagehide', () => {
    for (const column of columns) {
      column.removeOnChange(updateLater);
    }
  });
  followForm(form, update);
}

/**
 * The block itself, as an item on the form. A block that is not visible yet does not give its
 * window until later, so this never waits for the other blocks.
 */
export function ownItem(form: HostForm): Promise<HostItem | undefined> {
  const blocks = form.getControl().filter((item) => item.getControlType() === 'webresource');
  return new Promise((resolve) => {
    const checks = blocks.map(async (item) => {
      if ((await item.getContentWindow?.()) === window) {
        resolve(item);
      }
    });
    void Promise.allSettled(checks).then(() => {
      resolve(undefined);
    });
  });
}

/** The form hides the block, so the empty space disappears too. */
export async function hideBlock(form: HostForm): Promise<void> {
  (await ownItem(form))?.setVisible(false);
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
