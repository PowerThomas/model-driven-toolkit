import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import * as actions from '../form-actions';
import type { FormColumn, FormEvent } from '../form-actions/form';
import { withoutNote } from '../form-actions/parameters';

const TYPE_OPTIONS = [
  { text: '', value: -1 },
  { text: 'Person', value: 100000000 },
  { text: 'Corporate', value: 100000001 },
  { text: 'Government', value: 100000002 },
];

function column(type: string, value: unknown, options?: { text: string; value: number }[]) {
  const handlers: (() => void)[] = [];
  const fake: FormColumn = {
    getAttributeType: () => type,
    getValue: () => value,
    addOnChange: (handler) => {
      handlers.push(handler);
    },
    ...(options && { getOptions: () => options }),
  };
  return {
    fake,
    change(next: unknown) {
      value = next;
      handlers.forEach((handler) => {
        handler();
      });
    },
  };
}

function form(columns: Record<string, FormColumn>) {
  const known = new Map(Object.entries(columns));
  const visible = new Map<string, boolean>([
    ['tab_general', true],
    ['tab_financial', true],
  ]);
  const notifications: string[] = [];
  const onLoad: (() => void)[] = [];
  const event: FormEvent = {
    getFormContext: () => ({
      getAttribute: (name) => known.get(name) ?? null,
      data: {
        addOnLoad: (handler) => {
          onLoad.push(handler);
        },
      },
      ui: {
        tabs: {
          get: () =>
            [...visible.keys()].map((name) => ({
              getName: () => name,
              setVisible: (isVisible: boolean) => {
                visible.set(name, isVisible);
              },
            })),
        },
        setFormNotification: (message, level) => {
          notifications.push(`${level} ${message}`);
          return true;
        },
      },
    }),
  };
  return { event, visible, notifications, onLoad };
}

const showTabWhen = (event: FormEvent, ...parameters: unknown[]) => {
  (actions.showTabWhen as (event: FormEvent, ...rest: unknown[]) => void)(event, ...parameters);
};

test('the tab follows the choice on load, on change and after a refresh', () => {
  const type = column('optionset', 100000001, TYPE_OPTIONS);
  const page = form({ contoso_type: type.fake });
  showTabWhen(page.event, 'tab_financial', 'contoso_type', '100000001 // Corporate', '100000002');
  assert.equal(page.visible.get('tab_financial'), true);
  type.change(100000000);
  assert.equal(page.visible.get('tab_financial'), false);
  type.change(100000002);
  assert.equal(page.visible.get('tab_financial'), true);
  type.change(null);
  assert.equal(page.visible.get('tab_financial'), false);
  page.visible.set('tab_financial', true);
  page.onLoad.forEach((handler) => {
    handler();
  });
  assert.equal(page.visible.get('tab_financial'), false);
  assert.equal(page.visible.get('tab_general'), true);
  assert.deepEqual(page.notifications, []);
});

test('one matching option of a choices column is enough', () => {
  const types = column('multiselectoptionset', [100000000, 100000002], TYPE_OPTIONS);
  const page = form({ contoso_types: types.fake });
  showTabWhen(page.event, 'tab_financial', 'contoso_types', '100000002 // Government');
  assert.equal(page.visible.get('tab_financial'), true);
  types.change([100000000]);
  assert.equal(page.visible.get('tab_financial'), false);
});

test('a note works in every parameter and is never used', () => {
  const page = form({ contoso_type: column('optionset', 100000001, TYPE_OPTIONS).fake });
  showTabWhen(
    page.event,
    'tab_financial // Financieel',
    'contoso_type // Soort',
    '100000002 // Corporate',
  );
  assert.equal(page.visible.get('tab_financial'), false);
  assert.deepEqual(page.notifications, []);
});

test('only a space and // start a note', () => {
  assert.equal(withoutNote('https://contoso.com // Help page'), 'https://contoso.com');
  assert.equal(withoutNote('100000001 // Sales // EMEA'), '100000001');
  assert.equal(withoutNote('100000001'), '100000001');
  assert.equal(withoutNote('100000001 //'), '100000001');
  assert.equal(withoutNote(100000001), '100000001');
});

test('yes is 1 and no is 0', () => {
  const needed = column('boolean', false);
  const page = form({ contoso_needed: needed.fake });
  showTabWhen(page.event, 'tab_financial', 'contoso_needed', '1 // Yes');
  assert.equal(page.visible.get('tab_financial'), false);
  needed.change(true);
  assert.equal(page.visible.get('tab_financial'), true);
});

const mistakes: [string, unknown[], RegExp][] = [
  [
    'an unknown tab',
    ['tab_finance', 'contoso_type', '100000001'],
    /no tab with the name "tab_finance"\. The tabs on this form are "tab_general", "tab_financial"\./,
  ],
  ['no parameters', [], /no tab with the name ""/],
  ['no column', ['tab_financial'], /second value must be the logical name/],
  [
    'an unknown column',
    ['tab_financial', 'contoso_typ', '100000001'],
    /"contoso_typ" is not on this form/,
  ],
  ['a text column', ['tab_financial', 'contoso_name', '1'], /"contoso_name" is not a choice/],
  ['no values', ['tab_financial', 'contoso_type'], /at least one value.*"100000000 \/\/ Person"/],
  [
    'a label without a number',
    ['tab_financial', 'contoso_type', 'corporate'],
    /"corporate" must be the number.*"100000001 \/\/ Corporate"/,
  ],
  [
    'a label without //',
    ['tab_financial', 'contoso_type', '100000001 Corporate'],
    /goes after \/\/\..*"100000001 \/\/ Corporate"/,
  ],
  [
    'an unknown number',
    ['tab_financial', 'contoso_type', '100000009 // Corporate'],
    /no choice with the number 100000009.*"100000000 \/\/ Person"/,
  ],
];

for (const [name, parameters, expected] of mistakes) {
  test(`${name} leaves the tab alone and tells how to fix it`, (context) => {
    const log = context.mock.method(console, 'error', () => undefined);
    const page = form({
      contoso_type: column('optionset', null, TYPE_OPTIONS).fake,
      contoso_name: column('string', 'Contoso').fake,
    });
    showTabWhen(page.event, ...parameters);
    assert.equal(page.visible.get('tab_financial'), true);
    assert.equal(page.notifications.length, 1);
    assert.match(page.notifications[0], /^WARNING Form Actions, showTabWhen: /);
    assert.match(page.notifications[0], expected);
    assert.equal(log.mock.callCount(), 1);
  });
}

test('a missing execution context is a clear script error', () => {
  assert.throws(() => {
    showTabWhen('tab_financial' as unknown as FormEvent, 'contoso_type');
  }, /select "Pass execution context as first parameter"/);
});

test('an error that is not a mistake of the maker is not hidden', () => {
  const broken = { ...column('optionset', null).fake };
  broken.getValue = () => {
    throw new TypeError('platform');
  };
  const page = form({ contoso_type: broken });
  assert.throws(() => {
    showTabWhen(page.event, 'tab_financial', 'contoso_type', '1');
  }, TypeError);
});

test('the catalog describes exactly the functions that exist', () => {
  const catalog = JSON.parse(readFileSync('form-actions/catalog.json', 'utf8')) as {
    actions: { name: string }[];
  };
  assert.deepEqual(
    catalog.actions.map((action) => action.name).sort(),
    Object.keys(actions).sort(),
  );
});
