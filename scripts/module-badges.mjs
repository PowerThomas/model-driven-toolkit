// Badges with the number of controls or functions per module, counted from the source.
import { readFileSync } from 'node:fs';
import {
  readBlockCatalog,
  readCatalog,
  readCommandCatalog,
  readControls,
  readFormControls,
} from './skill-references.mjs';

const FONT = 'Verdana,Geneva,DejaVu Sans,sans-serif';

const widthOf = (text) => Math.round(text.length * 6.7) + 12;

export const countOf = (count, noun) => `${count} ${noun}${count === 1 ? '' : 's'}`;

export function badge(label, value) {
  const left = widthOf(label);
  const right = widthOf(value);
  const title = `${label}: ${value}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${left + right}" height="20" role="img" aria-label="${title}">
  <title>${title}</title>
  <clipPath id="r"><rect width="${left + right}" height="20" rx="3" /></clipPath>
  <g clip-path="url(#r)">
    <rect width="${left}" height="20" fill="#141413" />
    <rect x="${left}" width="${right}" height="20" fill="#ffd400" />
  </g>
  <g font-family="${FONT}" font-size="11" text-anchor="middle">
    <text x="${left / 2}" y="14" fill="#fff">${label}</text>
    <text x="${left + right / 2}" y="14" fill="#141413">${value}</text>
  </g>
</svg>
`;
}

export const customPageControlsBadge = () =>
  badge('Custom Page Controls', countOf(readControls().length, 'control'));

export const formActionsBadge = () =>
  badge('Form Actions', countOf(readCatalog().actions.length, 'function'));

export const commandActionsBadge = () =>
  badge('Command Actions', countOf(readCommandCatalog().actions.length, 'function'));

export const formBlocksBadge = () =>
  badge('Form Blocks', countOf(readBlockCatalog().blocks.length, 'block'));

export const formControlsBadge = () =>
  badge('Form Controls', countOf(readFormControls().length, 'control'));

const templateCount = () =>
  readFileSync('page-templates/solution/src/Other/Solution.xml', 'utf8').split(
    '<RootComponent type="300"',
  ).length - 1;

export const pageTemplatesBadge = () =>
  badge('Page Templates', countOf(templateCount(), 'template'));
