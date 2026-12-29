/** Everything after a space and "//" is a note for people. The space keeps web addresses intact. */
export const withoutNote = (parameter: unknown): string =>
  String(parameter)
    .replace(/\s\/\/.*$/, '')
    .trim();
