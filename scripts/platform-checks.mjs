import { createHash } from 'node:crypto';

const PCF = '@types/powerapps-component-framework';
const CLIENT = '@types/xrm';
const LEARN = 'https://learn.microsoft.com/en-us/power-apps/';
const CLIENT_DOCS = `${LEARN}developer/model-driven-apps/clientapi/`;

/** Published type definitions. `expected` describes the situation this toolkit is built for. */
export const TYPE_CHECKS = [
  {
    package: PCF,
    pattern: /\bnavigateTo\s*\(/,
    expected: false,
    changed: 'PCF now has an official navigateTo. Use it first in platform-access.ts.',
  },
  {
    package: PCF,
    pattern: /\bsidePanes\b/i,
    expected: false,
    changed: 'PCF now has official side panes. Use them first in platform-access.ts.',
  },
  {
    package: PCF,
    pattern: /GlobalNotification\s*\(/,
    expected: false,
    changed: 'PCF now has official app notifications. Use them first in platform-access.ts.',
  },
  {
    package: PCF,
    pattern: /ProgressIndicator\s*\(/,
    expected: false,
    changed: 'PCF now has an official progress indicator. Use it first in platform-access.ts.',
  },
  ...[
    ['navigateTo', /\bnavigateTo\s*\(/],
    ['sidePanes', /\bsidePanes\s*:/],
    ['showProgressIndicator', /\bshowProgressIndicator\s*\(/],
    ['closeProgressIndicator', /\bcloseProgressIndicator\s*\(/],
    ['addGlobalNotification', /\baddGlobalNotification\s*\(/],
    ['clearGlobalNotification', /\bclearGlobalNotification\s*\(/],
  ].map(([name, pattern]) => ({
    package: CLIENT,
    pattern,
    expected: true,
    changed: `The Client API no longer declares ${name}. Expect the matching control to stop working.`,
  })),
  ...[
    ['openFile', /\bopenFile\s*\(/],
    ['openAlertDialog', /\bopenAlertDialog\s*\(/],
    ['openErrorDialog', /\bopenErrorDialog\s*\(/],
    ['lookupObjects', /\blookupObjects\s*\(/],
  ].map(([name, pattern]) => ({
    package: PCF,
    pattern,
    expected: true,
    changed: `PCF no longer declares ${name}. Check File Saver, Record Picker and Message Dialog.`,
  })),
];

export const DOCUMENTS = [
  `${CLIENT_DOCS}reference/xrm-navigation/navigateto`,
  `${CLIENT_DOCS}reference/xrm-app-sidepanes`,
  `${CLIENT_DOCS}reference/xrm-app-appsidepane`,
  `${CLIENT_DOCS}reference/xrm-app/addglobalnotification`,
  `${CLIENT_DOCS}reference/xrm-app/clearglobalnotification`,
  `${CLIENT_DOCS}reference/xrm-utility/showprogressindicator`,
  `${CLIENT_DOCS}reference/xrm-utility/closeprogressindicator`,
  `${LEARN}developer/component-framework/reference/navigation`,
  `${LEARN}developer/component-framework/reference/utility`,
  `${LEARN}developer/component-framework/limitations`,
  // Form Blocks reach the form through parent.Xrm.Page.
  `${LEARN}maker/data-platform/powerapps-checker/rules/web/use-client-context`,
  // Form Controls use React and Fluent from Power Apps, and follow the theme of the app.
  `${LEARN}developer/component-framework/react-controls-platform-libraries`,
  `${LEARN}developer/component-framework/fluent-modern-theming`,
  `${LEARN}maker/model-driven-apps/modern-theme-overrides`,
  // Power Fx gains a feature here: the matching control may no longer be needed.
  `${LEARN}maker/model-driven-apps/page-powerfx-in-model-app`,
  'https://learn.microsoft.com/en-us/power-platform/power-fx/reference/function-download',
];

export function checkTypes(definitions) {
  return TYPE_CHECKS.filter(
    (check) =>
      definitions.has(check.package) &&
      check.pattern.test(definitions.get(check.package)) !== check.expected,
  ).map((check) => check.changed);
}

/** Hashes the article text only, so layout, scripts and tracking values cause no alerts. */
export function fingerprint(html) {
  const start = html.indexOf('<h1');
  const end = html.lastIndexOf('</main>');
  if (start < 0 || end < start) {
    throw new Error('The page has no recognizable article.');
  }
  const text = html
    .slice(start, end)
    .replace(/<(script|style|button|time|local-time)\b[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return createHash('sha256').update(text).digest('hex').slice(0, 16);
}

export function compareDocuments(baseline, current) {
  const known = new Map(Object.entries(baseline));
  return [...current]
    .filter(([url, hash]) => known.get(url) !== hash)
    .map(([url]) =>
      known.has(url) ? `Documentation changed: ${url}` : `Not reviewed yet: ${url}`,
    );
}

export function report(findings, failures) {
  return [
    'The scheduled platform watch found something to review.',
    '',
    ...(findings.length > 0 ? ['## Changes', ...findings.map((line) => `- ${line}`), ''] : []),
    ...(failures.length > 0
      ? ['## Could not be checked', ...failures.map((line) => `- ${line}`), '']
      : []),
    '## What to do',
    '1. Read the change and test the affected part in a non-production app.',
    '2. Fix `core/host/platform-access.ts` if access changed. No other file touches the platform.',
    '3. Run `npm run watch:accept` and commit the new baseline to confirm the review.',
  ].join('\n');
}
