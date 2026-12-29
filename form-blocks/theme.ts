import { channelsOf, contrastWithWhite, isHexColor, READABLE } from '../core/color';

/** The colors of the app that a block needs. */
export interface Theme {
  brand?: string;
  font?: string;
}

const darker = (color: string) =>
  `#${channelsOf(color)
    .map((channel) =>
      Math.floor(channel * 0.95)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;

/** The app also makes a light theme color darker, unless the theme says that it is locked. */
function readable(color: string): string {
  return contrastWithWhite(color) >= READABLE ? color : readable(darker(color));
}

/** Reads the custom theme of the app, which is an XML web resource. */
export function readTheme(xml: string): Theme {
  const attributes = new Map(
    [...(/<CustomTheme\b([^>]*)>/.exec(xml)?.[1] ?? '').matchAll(/([\w-]+)\s*=\s*"([^"]*)"/g)].map(
      (match) => [match[1], match[2].trim()],
    ),
  );
  const primary = attributes.get('primary') ?? '';
  const base = attributes.get('basePaletteColor') ?? '';
  const font = attributes.get('font');
  const isLocked = attributes.get('lockPrimary') === 'true';
  const generated = isHexColor(base) ? (isLocked ? base : readable(base)) : undefined;
  const brand = isHexColor(primary) ? primary : generated;
  return { ...(brand && { brand }), ...(font && { font }) };
}
