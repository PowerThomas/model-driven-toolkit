import { ownLanguage } from '../core/languages';
import { languages } from './block-text';

/** Reads "Contact details [1043] Contactgegevens". Without a text it is only a line. */
export function readDivider(data: string, language: string): string {
  const [main, ...others] = languages(data);
  return (ownLanguage(others, language) ?? main).trim();
}
