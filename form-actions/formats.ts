import { SettingError } from '../core/parameters';
import { safeRegex } from './safe-regex';

export interface Format {
  isValid: (value: string) => boolean;
  /** What the user sees. A maker can replace it. */
  message: string;
  /** The one way to save a right value, for a format that people write in more ways. */
  tidy?: (value: string) => string;
}

const compact = (value: string) => value.replace(/[\s.-]/g, '').toUpperCase();

const withoutSpaces = (value: string) => value.replace(/\s/g, '').toUpperCase();

/** A postal code with one space before its last signs. */
const spaceBefore = (count: number) => (value: string) => {
  const code = withoutSpaces(value);
  return `${code.slice(0, -count)} ${code.slice(-count)}`;
};

/** The check digits of ISO 13616: letters become numbers, and the rest after division by 97 is 1. */
function isIban(value: string): boolean {
  const iban = withoutSpaces(value);
  if (!/^[A-Z]{2}\d{2}[A-Z\d]{11,30}$/.test(iban)) {
    return false;
  }
  const digits = (iban.slice(4) + iban.slice(0, 4)).replace(/[A-Z]/g, (letter) =>
    String(parseInt(letter, 36)),
  );
  return Array.from(digits).reduce((rest, digit) => (rest * 10 + Number(digit)) % 97, 0) === 1;
}

/** The "elfproef" of a Dutch citizen service number. */
function isBsn(value: string): boolean {
  const digits = compact(value);
  if (!/^\d{8,9}$/.test(digits) || Number(digits) === 0) {
    return false;
  }
  const sum = Array.from(digits.padStart(9, '0')).reduce(
    (total, digit, index) => total + Number(digit) * (index === 8 ? -1 : 9 - index),
    0,
  );
  return sum % 11 === 0;
}

/** One name and a domain with at least one point. */
function isEmail(value: string): boolean {
  const [name, domain = '', ...rest] = value.split('@');
  const parts = domain.split('.');
  return (
    !/[\s,;]/.test(value) &&
    name !== '' &&
    rest.length === 0 &&
    parts.length > 1 &&
    !parts.includes('')
  );
}

/** Seven to fifteen digits, with the signs that people use between them. */
const isPhone = (value: string) =>
  /^\+?[\d\s().-]+$/.test(value) && /^\d{7,15}$/.test(value.replace(/\D/g, ''));

const isUrl = (value: string) => /^https?:\/\/\S+$/i.test(value) && URL.canParse(value);

const FORMATS = new Map<string, Format>([
  [
    'iban',
    {
      isValid: isIban,
      message: 'This is not a valid IBAN. Check for typing mistakes.',
      tidy: withoutSpaces,
    },
  ],
  [
    'bic',
    {
      isValid: (value) => /^[A-Z]{6}(?:[A-Z\d]{2}|[A-Z\d]{5})$/.test(withoutSpaces(value)),
      message: 'A BIC has 8 or 11 letters and digits, such as ABNANL2A.',
      tidy: withoutSpaces,
    },
  ],
  [
    'vat',
    {
      isValid: (value) => /^[A-Z]{2}[A-Z\d+*]{2,12}$/.test(compact(value)),
      message: 'Start the VAT number with the letters of the country, such as NL123456789B01.',
      tidy: compact,
    },
  ],
  ['email', { isValid: isEmail, message: 'Fill in one email address, such as kim@contoso.com.' }],
  ['phone', { isValid: isPhone, message: 'Fill in a phone number, such as +31 20 123 4567.' }],
  ['url', { isValid: isUrl, message: 'Fill in a web address, such as https://contoso.com.' }],
  ['digits', { isValid: (value) => /^\d+$/.test(value), message: 'Use only digits.' }],
  [
    'nl-postcode',
    {
      isValid: (value) => /^[1-9]\d{3} ?(?!S[ADS])[A-Z]{2}$/i.test(value),
      message: 'Fill in a Dutch postal code, such as 1234 AB.',
      tidy: spaceBefore(2),
    },
  ],
  ['nl-kvk', { isValid: (value) => /^\d{8}$/.test(value), message: 'A KVK number has 8 digits.' }],
  [
    'nl-bsn',
    {
      isValid: isBsn,
      message: 'This is not a valid citizen service number (BSN).',
      tidy: (value) => compact(value).padStart(9, '0'),
    },
  ],
  [
    'uk-postcode',
    {
      isValid: (value) => /^[A-Z]{1,2}\d[A-Z\d]? ?\d[A-Z]{2}$/i.test(value),
      message: 'Fill in a UK postcode, such as SW1A 1AA.',
      tidy: spaceBefore(3),
    },
  ],
  [
    'us-zip',
    {
      isValid: (value) => /^(?:\d{5}|\d{5}-\d{4})$/.test(value),
      message: 'Fill in a ZIP code, such as 98052 or 98052-6399.',
    },
  ],
]);

/** The signs of a pattern that stand for another sign. */
const SIGNS = new Map([
  ['#', { test: /^\d$/, name: 'a digit' }],
  ['@', { test: /^[a-z]$/i, name: 'a letter' }],
  ['*', { test: /^[a-z\d]$/i, name: 'a letter or digit' }],
]);

function fits(value: string, pattern: string): boolean {
  const wanted = new Map(Array.from(pattern).entries());
  const signs = Array.from(value);
  return (
    signs.length === wanted.size &&
    signs.every((sign, place) => {
      const sample = wanted.get(place) ?? '';
      return SIGNS.get(sample)?.test.test(sign) ?? sign === sample;
    })
  );
}

/** "INV-####" or "P#### or Q######". Every sign that is not in the list is itself. */
function patternFormat(text: string): Format {
  const patterns = text.split(/\s+or\s+/).map((part) => part.trim());
  const legend = [...SIGNS]
    .filter(([sign]) => text.includes(sign))
    .map(([sign, { name }]) => `${sign} is ${name}`)
    .join(', ');
  return {
    isValid: (value) => patterns.some((pattern) => fits(value, pattern)),
    message: `Use the format ${text}. ${legend}.`,
  };
}

const REGEX = /^regex:\s*/i;

export function readFormat(text: string): Format {
  if (REGEX.test(text)) {
    const source = text.replace(REGEX, '');
    return { isValid: safeRegex(source), message: 'This does not have the right format.' };
  }
  const known = FORMATS.get(text.toLowerCase());
  if (known) {
    return known;
  }
  if (!/[#@*]/.test(text)) {
    throw new SettingError(
      `the format "${text}" must be ${[...FORMATS.keys()].join(', ')}, a pattern such as INV-####, or regex: with an expression.`,
    );
  }
  return patternFormat(text);
}
