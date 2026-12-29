/** Everything after a space and "//" is a note for people. The space keeps web addresses intact. */
export const withoutNote = (parameter: unknown): string =>
  String(parameter)
    .replace(/\s\/\/.*$/, '')
    .trim();

/** A mistake in the settings of a function. The message tells the maker how to fix it. */
export class SettingError extends Error {}
