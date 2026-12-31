import { SettingError } from '../core/parameters';
import { cleanLines } from './text';

const INTENTS = ['info', 'success', 'warning', 'error'] as const;

export type Intent = (typeof INTENTS)[number];

export type TextPart = string | { text: string; url: string };

export interface BlockText {
  title: string;
  body: TextPart[];
  /** Hide the block as soon as the record is saved. */
  untilSaved: boolean;
}

export interface MessageBarText extends BlockText {
  intent: Intent;
}

const UNTIL_SAVED = 'until saved';

const EXAMPLE = 'Save the order first. | Then you can add order lines.';

const isIntent = (value: string): value is Intent => (INTENTS as readonly string[]).includes(value);

export const split = (value: string) => value.split('|').map((part) => part.trim());

/** Turns [Read more](https://contoso.com) into a link. Everything else stays plain text. */
function textParts(text: string): TextPart[] {
  const parts: TextPart[] = [];
  let end = 0;
  for (const match of text.matchAll(/\[([^\]]+)\]\((https:\/\/[^\s)]+)\)/g)) {
    parts.push(text.slice(end, match.index), { text: match[1], url: match[2] });
    end = match.index + match[0].length;
  }
  parts.push(text.slice(end));
  return parts.filter((part) => part !== '');
}

export const namesIn = (value: string): string[] =>
  value
    .split(',')
    .map((name) => name.trim())
    .filter((name) => name !== '');

/** The text in the language of the user, when there is one. */
export function ownLanguage(others: string[], language: string): string | undefined {
  const own = others.findIndex((part, index) => index % 2 === 0 && part === language);
  return own < 0 ? undefined : others[own + 1];
}

/** Uses the text in the language of the user, or else the first text. */
function blockText(parts: string[], others: string[], language: string): BlockText {
  const untilSaved = parts[parts.length - 1] === UNTIL_SAVED;
  const main = untilSaved ? parts.slice(0, -1) : parts;
  const own = ownLanguage(others, language);
  const [title = '', ...body] = own === undefined ? main : split(own);
  if (!title && body.join('') === '') {
    throw new SettingError(`add a title or a body. For example: ${EXAMPLE}`);
  }
  return { untilSaved, title, body: textParts(body.join(' | ')) };
}

/** Other languages follow the first text: "Save first [1043] Sla eerst op". */
export const languages = (data: string) => cleanLines(data).split(/\[(\d{4,5})\](?!\()/);

/** Reads "info | Title | Body | until saved". */
export function readMessageBar(data: string, language: string): MessageBarText {
  const [main, ...others] = languages(data);
  const [intent, ...parts] = split(main);
  if (!isIntent(intent)) {
    throw new SettingError(
      `"${intent}" must be info, success, warning or error. For example: info | ${EXAMPLE}`,
    );
  }
  return { intent, ...blockText(parts, others, language) };
}

/** Reads "Title | Body | until saved". */
export function readEmptyState(data: string, language: string): BlockText {
  const [main, ...others] = languages(data);
  return blockText(split(main), others, language);
}
