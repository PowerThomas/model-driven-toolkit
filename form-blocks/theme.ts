/** The colors of the app that a block needs. */
export interface Theme {
  brand?: string;
  font?: string;
}

const HEX = /^#[\da-f]{6}$/i;

/** The contrast that text needs on a background, for readers with less sight. */
const READABLE = 4.5;

const channels = (color: string) =>
  [1, 3, 5].map((start) => parseInt(color.slice(start, start + 2), 16));

function contrastWithWhite(color: string): number {
  const [red, green, blue] = channels(color).map((channel) => {
    const share = channel / 255;
    return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
  });
  return 1.05 / (0.2126 * red + 0.7152 * green + 0.0722 * blue + 0.05);
}

const darker = (color: string) =>
  `#${channels(color)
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
  const generated = HEX.test(base) ? (isLocked ? base : readable(base)) : undefined;
  const brand = HEX.test(primary) ? primary : generated;
  return { ...(brand && { brand }), ...(font && { font }) };
}
