import { withoutNote } from '../core/parameters';

/** The parameter can have more than one line, and every line can have a note. */
export const cleanLines = (data: string): string =>
  data
    .split(/\r?\n/)
    .map(withoutNote)
    .filter((line) => line !== '')
    .join(' ');
