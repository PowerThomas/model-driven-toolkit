import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import * as actions from '../form-actions';
import type {
  EditableColumn,
  FormContext,
  FormEvent,
  FormField,
  FormProcess,
} from '../core/form/form';
import { safeRegex } from '../form-actions/safe-regex';
import { readFormat } from '../form-actions/formats';
import { withoutNote } from '../core/parameters';

const TYPE_OPTIONS = [
  { text: '', value: -1 },
  { text: 'Person', value: 100000000 },
  { text: 'Corporate', value: 100000001 },
  { text: 'Government', value: 100000002 },
];

/** The errors at the fields of the last test. */
const errors: string[] = [];

/** The fields that got the focus in the last test. */
const focused: string[] = [];

/** Sections that are hidden and tabs that are open, for the fields of the last test. */
const hiddenPlaces = new Set<string>();
const openTabs = new Set<string>();

type Handler = (event: FormEvent) => void;

function field(name: string, place: string, disabled = false, tables?: string[]) {
  let isDisabled = disabled;
  const fake: FormField & { getAttribute(): unknown } = {
    getName: () => name,
    getDisabled: () => isDisabled,
    setDisabled: (value) => {
      isDisabled = value;
    },
    getVisible: () => true,
    setFocus: () => {
      focused.push(`${place}/${name}`);
    },
    getParent: () => ({
      getName: () => place,
      getVisible: () => !hiddenPlaces.has(place),
      getParent: () => ({
        getVisible: () => !hiddenPlaces.has(`tab_${place}`),
        getDisplayState: () => (openTabs.has(`tab_${place}`) ? 'expanded' : 'collapsed'),
      }),
    }),
    setNotification: (message) => {
      errors.push(`${name}: ${message}`);
      return true;
    },
    clearNotification: () => {
      errors.length = 0;
      return true;
    },
    getAttribute: () => null,
    ...(tables && { getEntityTypes: () => tables }),
  };
  return fake;
}

function column(
  type: string,
  value: unknown,
  options?: { text: string; value: number }[],
  fields: FormField[] = [],
  name = '',
) {
  const handlers: Handler[] = [];
  const saved = value;
  let level = 'none';
  const event = { getEventSource: () => fake } as unknown as FormEvent;
  const fake: EditableColumn = {
    getName: () => name,
    getAttributeType: () => type,
    getUserPrivilege: () => ({ canRead: true, canUpdate: true, canCreate: true }),
    getIsDirty: () => value !== saved,
    getValue: () => value,
    setValue: (next) => {
      value = next;
    },
    fireOnChange: () => {
      handlers.forEach((handler) => {
        handler(event);
      });
    },
    addOnChange: (handler) => {
      handlers.push(handler);
    },
    getRequiredLevel: () => level,
    setRequiredLevel: (next) => {
      level = next;
    },
    controls: { get: () => fields },
    ...(options && { getOptions: () => options }),
  };
  return {
    fake,
    change(next: unknown) {
      value = next;
      fake.fireOnChange();
    },
  };
}

const LOAD = {};
const SAVE = { getSaveMode: () => 1 };

function form(
  columns: Record<string, EditableColumn>,
  formType = 2,
  sections: Record<string, FormField[]> = {},
  process?: FormProcess,
) {
  const known = new Map(Object.entries(columns));
  const visible = new Map<string, boolean>([
    ['tab_general', true],
    ['tab_financial', true],
  ]);
  const visibleSections = new Map<string, boolean>();
  const notifications: string[] = [];
  const onLoad: (() => void)[] = [];
  const onSave: Parameters<FormContext['data']['entity']['addOnSave']>[0][] = [];
  const context: FormContext = {
    getAttribute: ((name?: string) =>
      name === undefined
        ? [...known.values()]
        : (known.get(name) ?? null)) as FormContext['getAttribute'],
    data: {
      entity: {
        getEntityName: () => 'contoso_order',
        addOnSave: (handler) => {
          onSave.push(handler);
        },
      },
      ...(process && { process }),
      addOnLoad: (handler) => {
        onLoad.push(handler);
      },
    },
    ui: {
      getFormType: () => formType,
      tabs: {
        get: () =>
          [...visible.keys()].map((name) => ({
            getName: () => name,
            setVisible: (isVisible: boolean) => {
              visible.set(name, isVisible);
            },
            sections: {
              get: () =>
                (name === 'tab_general' ? Object.entries(sections) : []).map(
                  ([section, fields]) => ({
                    getName: () => section.trim(),
                    setVisible: (isVisible: boolean) => {
                      visibleSections.set(section, isVisible);
                    },
                    controls: { get: () => [...fields, { getName: () => 'WebResource_help' }] },
                  }),
                ),
            },
          })),
      },
      setFormNotification: (message, level) => {
        notifications.push(`${level} ${message}`);
        return true;
      },
    },
  };
  const on = (source: unknown, args: unknown) =>
    ({
      getFormContext: () => context,
      getEventSource: () => source,
      getEventArgs: () => args,
      getContext: () => ({ userSettings: { userId: '{ABC}', userName: 'Kim', languageId: 1043 } }),
    }) as FormEvent;
  return {
    event: on({}, LOAD),
    save: on({}, SAVE),
    changeOf: (source: EditableColumn) => on(source, null),
    visible,
    visibleSections,
    notifications,
    onLoad,
    /** Whether the form saves. */
    trySave: (mode = 1) => {
      let isSaved = true;
      onSave.forEach((handler) => {
        handler({
          getEventArgs: () => ({
            getSaveMode: () => mode,
            preventDefault: () => {
              isSaved = false;
            },
            isDefaultPrevented: () => !isSaved,
          }),
        });
      });
      return isSaved;
    },
  };
}

const showTabWhen = (event: FormEvent, ...parameters: unknown[]) => {
  actions.showTabWhen(event, ...parameters);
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

type Rule = (event: FormEvent, ...rest: unknown[]) => void;
const run = (rule: Rule, event: FormEvent, ...parameters: unknown[]) => {
  rule(event, ...parameters);
};

test('a section follows the choice', () => {
  const type = column('optionset', 100000000, TYPE_OPTIONS);
  const page = form({ contoso_type: type.fake }, 2, { sec_a: [], sec_b: [] });
  run(actions.showSectionWhen, page.event, 'sec_a', 'contoso_type', '100000001');
  assert.equal(page.visibleSections.get('sec_a'), false);
  type.change(100000001);
  assert.equal(page.visibleSections.get('sec_a'), true);
  assert.equal(page.visibleSections.has('sec_b'), false);
});

test('a column that is on the form three times can be locked everywhere or in one place', () => {
  const fields = [
    field('contoso_note', 'sec_a'),
    field('contoso_note1', 'sec_b'),
    field('header_contoso_note', 'other'),
  ];
  const locked = () => fields.map((item) => item.getDisabled());
  const note = column('string', 'x', undefined, fields, 'contoso_note');
  const type = column('optionset', 100000001, TYPE_OPTIONS);
  const page = form({ contoso_note: note.fake, contoso_type: type.fake }, 2, {
    sec_a: [fields[0]],
    sec_b: [fields[1]],
  });
  run(actions.lockFieldWhen, page.event, 'sec_b/contoso_note', 'contoso_type', '100000001');
  assert.deepEqual(locked(), [false, true, false]);
  run(actions.lockFieldWhen, page.event, 'header/contoso_note', 'contoso_type', '100000002');
  assert.deepEqual(locked(), [false, true, false]);
  type.change(100000002);
  assert.deepEqual(locked(), [false, false, true]);
  run(actions.lockFieldWhen, page.event, 'contoso_note', 'contoso_type', '100000002');
  assert.deepEqual(locked(), [true, true, true]);
  type.change(null);
  assert.deepEqual(locked(), [false, false, false]);
});

test('a field opens only when no rule locks it, and never when it was read-only already', () => {
  const open = field('contoso_note', 'sec_a');
  const readOnly = field('contoso_total', 'sec_a', true);
  const type = column('optionset', 100000001, TYPE_OPTIONS);
  const done = column('boolean', true);
  const page = form({ contoso_type: type.fake, contoso_done: done.fake }, 2, {
    sec_a: [open, readOnly],
  });
  run(actions.lockSectionWhen, page.event, 'sec_a', 'contoso_type', '100000001');
  run(actions.lockSectionWhen, page.event, 'sec_a', 'contoso_done', '1 // Yes');
  type.change(100000000);
  assert.equal(open.getDisabled(), true);
  done.change(false);
  assert.equal(open.getDisabled(), false);
  assert.equal(readOnly.getDisabled(), true);
  assert.deepEqual(page.notifications, []);
});

function filled(type: string, text: string, options?: typeof TYPE_OPTIONS, fields?: FormField[]) {
  const target = column(type, null, options, fields, 'contoso_target');
  const page = form({ contoso_target: target.fake });
  run(actions.setValue, page.save, 'contoso_target', text);
  assert.deepEqual(page.notifications, []);
  return target.fake.getValue();
}

test('a value gets the type of the column', () => {
  assert.equal(filled('optionset', '100000001 // Corporate', TYPE_OPTIONS), 100000001);
  assert.deepEqual(
    filled('multiselectoptionset', '100000001, 100000002 // Corporate, Government', TYPE_OPTIONS),
    [100000001, 100000002],
  );
  assert.equal(filled('boolean', '1 // Yes'), true);
  assert.equal(filled('string', 'See https://contoso.com'), 'See https://contoso.com');
  assert.equal(filled('money', '1250.50'), 1250.5);
  assert.deepEqual(filled('datetime', '2027-01-31'), new Date(2027, 0, 31));
  const today = new Date();
  assert.deepEqual(
    filled('datetime', 'today + 14 // two weeks'),
    new Date(today.getFullYear(), today.getMonth(), today.getDate() + 14),
  );
  assert.ok(Number(filled('datetime', 'now')) - Number(today) < 1000);
  assert.deepEqual(
    filled('lookup', 'me', undefined, [field('ownerid', 'a', false, ['systemuser', 'team'])]),
    [{ id: '{ABC}', name: 'Kim', entityType: 'systemuser' }],
  );
});

test('opening an existing or closed record changes nothing', () => {
  for (const [formType, expected] of [
    [1, 'New'],
    [2, 'Old'],
    [3, 'Old'],
    [4, 'Old'],
  ] as const) {
    const target = column('string', 'Old', undefined, [], 'contoso_target');
    const page = form({ contoso_target: target.fake }, formType);
    run(actions.setValue, page.event, 'contoso_target', 'New');
    assert.equal(target.fake.getValue(), expected);
  }
});

test('an action runs at its own moment, and only when its condition is true', () => {
  const type = column('optionset', 100000000, TYPE_OPTIONS, [], 'contoso_type');
  const note = column('string', 'Old', undefined, [], 'contoso_note');
  const other = column('string', 'Old', undefined, [], 'contoso_other');
  const page = form({
    contoso_type: type.fake,
    contoso_note: note.fake,
    contoso_other: other.fake,
  });
  const event = page.changeOf(type.fake);
  type.fake.addOnChange(() => {
    run(actions.setValueWhen, event, 'contoso_note', 'New', 'contoso_type', '100000001');
    run(actions.clearValueWhen, event, 'contoso_note', 'contoso_type', '100000002');
  });
  assert.equal(note.fake.getValue(), 'Old');
  type.change(100000001);
  assert.equal(note.fake.getValue(), 'New');
  type.change(100000000);
  assert.equal(note.fake.getValue(), 'New');
  type.change(100000002);
  assert.equal(note.fake.getValue(), null);
  run(actions.clearValue, page.save, 'contoso_type', 'contoso_other');
  assert.deepEqual([type.fake.getValue(), other.fake.getValue()], [null, null]);
});

test('a column that column security closes is skipped, so the record can still be saved', (context) => {
  context.mock.method(console, 'error', () => undefined);
  const secured = (value: unknown, privilege: object) => {
    const { fake } = column('string', value, undefined, [], 'contoso_secret');
    fake.getUserPrivilege = () => ({
      canRead: true,
      canUpdate: false,
      canCreate: false,
      ...privilege,
    });
    return fake;
  };
  const note = column('string', 'Old', undefined, [], 'contoso_note').fake;
  const cleared = form({ contoso_secret: secured('Old', {}), contoso_note: note });
  run(actions.clearValue, cleared.save, 'contoso_secret', 'contoso_note');
  assert.equal(note.getValue(), null);
  assert.equal(cleared.notifications.length, 1);
  assert.match(cleared.notifications[0] ?? '', /change "contoso_secret".*Update permission/);

  const cases: [unknown, object, number, unknown, RegExp | undefined][] = [
    ['Old', {}, 2, 'Old', /Update permission/],
    ['Old', { canUpdate: true }, 1, 'Old', /Create permission/],
    ['Old', { canCreate: true }, 1, 'New', undefined],
    ['Old', { canUpdate: true }, 2, 'New', undefined],
    ['New', {}, 2, 'New', undefined],
    [null, { canRead: false }, 2, null, /Update permission/],
  ];
  cases.forEach(([value, privilege, type, expected, message]) => {
    const fake = secured(value, privilege);
    const page = form({ contoso_secret: fake }, type);
    run(actions.setValue, page.save, 'contoso_secret', 'New');
    assert.equal(fake.getValue(), expected);
    assert.equal(page.notifications.length, message ? 1 : 0);
    assert.match(page.notifications[0] ?? '', message ?? /^$/);
  });
});

test('rules that start each other stop, and an equal value starts nothing', () => {
  const left = column('integer', 0, undefined, [], 'contoso_left');
  const right = column('integer', 0, undefined, [], 'contoso_right');
  const page = form({ contoso_left: left.fake, contoso_right: right.fake });
  let count = 0;
  left.fake.addOnChange(() => {
    count += 1;
    run(actions.setValue, page.changeOf(left.fake), 'contoso_right', String(count));
  });
  right.fake.addOnChange(() => {
    count += 1;
    run(actions.setValue, page.changeOf(right.fake), 'contoso_left', String(count));
  });
  run(actions.setValue, page.save, 'contoso_left', '50');
  assert.equal(count, 2);
  run(actions.setValue, page.save, 'contoso_left', '50');
  assert.equal(count, 2);
});

const newMistakes: [Rule, 'event' | 'save', unknown[], RegExp][] = [
  [actions.showSectionWhen, 'save', ['sec_a'], /move this event handler to On Load/],
  [actions.showTabWhen, 'save', ['tab_general'], /move this event handler to On Load/],
  [actions.showSectionWhen, 'event', ['sec_x'], /The sections on this form are "sec_a", "sec_b"/],
  [actions.showSectionWhen, 'event', ['sec_b'], /more than one section/],
  [actions.lockFieldWhen, 'event', ['sec_x/contoso_note'], /no section with the name "sec_x"/],
  [actions.lockFieldWhen, 'event', ['header/contoso_note'], /has no field in "header"/],
  [actions.setValue, 'save', ['contoso_note'], /second value must be the new value/],
  [actions.setValue, 'save', ['contoso_note', 'x', 'contoso_type'], /Use setValueWhen/],
  [actions.setValue, 'save', ['contoso_note', 'x'.repeat(11)], /allows 10 characters/],
  [actions.setValue, 'save', ['contoso_total', '1,250'], /must be a number/],
  [actions.setValue, 'save', ['contoso_total', '1.5'], /whole number/],
  [actions.setValue, 'save', ['contoso_total', '500'], /allows 0 to 100/],
  [actions.setValue, 'save', ['contoso_date', '2027-02-31'], /must be "today"/],
  [actions.setValue, 'save', ['contoso_date', 'tomorrow'], /must be "today"/],
  [actions.setValue, 'save', ['contoso_account', 'me'], /can only get "me"/],
  [actions.setValue, 'save', ['statecode', '1'], /cannot fill in the column "statecode"/],
  [actions.setValueWhen, 'save', ['contoso_note', 'x'], /third value must be the logical name/],
  [actions.clearValue, 'save', ['contoso_done'], /cannot be empty\. Use setValue/],
  [actions.clearValue, 'save', [], /first value must be the logical name/],
];

test('a mistake changes nothing and tells how to fix it', (context) => {
  context.mock.method(console, 'error', () => undefined);
  for (const [rule, moment, parameters, expected] of newMistakes) {
    const columns = {
      contoso_note: column('string', 'Old', undefined, [field('contoso_note', 'sec_a')]).fake,
      contoso_total: column('integer', 1).fake,
      contoso_date: column('datetime', null).fake,
      contoso_account: column('lookup', null, undefined, [field('a', 'b', false, ['account'])])
        .fake,
      contoso_done: column('boolean', false, undefined, [], 'contoso_done').fake,
      statecode: column('optionset', 0, undefined, [], 'statecode').fake,
    };
    columns.contoso_note.getMaxLength = () => 10;
    columns.contoso_total.getMin = () => 0;
    columns.contoso_total.getMax = () => 100;
    const page = form(columns, 2, { sec_a: [], sec_b: [], 'sec_b ': [] });
    run(rule, moment === 'save' ? page.save : page.event, ...parameters);
    assert.equal(page.notifications.length, 1, String(expected));
    assert.match(page.notifications[0], expected);
    assert.equal(columns.contoso_note.getValue(), 'Old');
  }
});

function withTable(read: () => unknown) {
  Object.defineProperty(globalThis, 'Xrm', {
    value: { Utility: { getEntityMetadata: read } },
    configurable: true,
  });
}

/** Lets the check of the column finish. */
const settled = () => new Promise((resolve) => setImmediate(resolve));

const optionsOf = (all: typeof TYPE_OPTIONS) => {
  const shown = [...all];
  return {
    shown,
    getOptions: () => [...shown],
    addOption: (option: { text: string; value: number }, index = shown.length) => {
      shown.splice(index, 0, option);
    },
    removeOption: (value: number) => {
      shown.splice(
        shown.findIndex((option) => option.value === value),
        1,
      );
    },
  };
};

test('options follow the other column, keep their order and keep the current choice', () => {
  const options = optionsOf(TYPE_OPTIONS);
  const target = column(
    'optionset',
    100000000,
    TYPE_OPTIONS,
    [Object.assign(field('contoso_type', 'sec_a'), options)],
    'contoso_type',
  );
  const done = column('boolean', false);
  const page = form({ contoso_type: target.fake, contoso_done: done.fake });
  const shown = () => options.shown.map((option) => option.text).join();
  const rule = (allowed: string, value: string) => {
    run(actions.filterOptionsWhen, page.event, 'contoso_type', allowed, 'contoso_done', value);
  };
  rule('100000001, 100000002 // Corporate, Government', '1');
  rule('100000002 // Government', '1');
  rule('100000000 // Person', '0');
  assert.equal(shown(), ',Person');
  done.change(true);
  assert.equal(shown(), ',Person,Government');
  assert.equal(target.fake.getValue(), 100000000);
  target.change(100000002);
  assert.equal(shown(), ',Government');
  done.change(null);
  assert.equal(shown(), ',Person,Corporate,Government');
  assert.deepEqual(page.notifications, []);
});

test('a hidden option stays hidden when the other options come back', async (context) => {
  context.after(() => Reflect.deleteProperty(globalThis, 'Xrm'));
  const descriptor = { OptionSet: [{ Value: 100000002, IsHidden: true }, { Value: 100000001 }] };
  withTable(() =>
    Promise.resolve({
      Attributes: new Map([['contoso_type', { attributeDescriptor: descriptor }]]),
    }),
  );
  const options = optionsOf(TYPE_OPTIONS);
  const fields = [Object.assign(field('contoso_type', 'sec_a'), options)];
  const target = column('optionset', 100000001, TYPE_OPTIONS, fields, 'contoso_type');
  const done = column('boolean', true);
  const page = form({ contoso_type: target.fake, contoso_done: done.fake });
  run(actions.filterOptionsWhen, page.event, 'contoso_type', '100000001', 'contoso_done', '1');
  await settled();
  const shown = () => options.shown.map((option) => option.text).join();
  assert.equal(shown(), ',Corporate');
  done.change(false);
  assert.equal(shown(), ',Person,Corporate');
  target.change(100000002);
  assert.equal(shown(), ',Person,Corporate,Government');
  target.change(100000000);
  assert.equal(shown(), ',Person,Corporate');
});

function lookup(tables: string[]) {
  const searches: (() => void)[] = [];
  let found: string[] = [];
  const fake = Object.assign(field('contoso_contact', 'sec_a', false, tables), {
    addPreSearch: (handler: () => void) => {
      searches.push(handler);
    },
    addCustomFilter: (filter: string, table: string) => {
      found.push(`${table}: ${filter}`);
    },
  });
  return {
    fake: column('lookup', null, undefined, [fake], 'contoso_contact').fake,
    search: () => {
      found = [];
      searches.forEach((handler) => {
        handler();
      });
      return found;
    },
  };
}

test('a lookup is filtered with the value of the moment', () => {
  const contact = lookup(['contact']);
  const name = column('string', null);
  const page = form({ contoso_contact: contact.fake, contoso_name: name.fake });
  run(actions.filterLookupBy, page.event, 'contoso_contact', 'company', 'contoso_name');
  assert.deepEqual(contact.search(), []);
  const expected = (value: string) => [
    `contact: <filter type="or"><condition attribute="company" operator="eq" value="${value}" /></filter>`,
  ];
  for (const [value, text] of [
    ['"A" & <B>', '&quot;A&quot; &amp; &lt;B>'],
    [100000001, '100000001'],
    [false, '0'],
    [[{ id: '{1}' }], '{1}'],
  ] as const) {
    name.change(value);
    assert.deepEqual(contact.search(), expected(text));
  }
  assert.deepEqual(page.notifications, []);
});

test('a lookup is only filtered when the condition is true', () => {
  const contact = lookup(['account', 'contact']);
  const done = column('boolean', false);
  const page = form({ contoso_contact: contact.fake, contoso_done: done.fake });
  run(
    actions.filterLookupWhen,
    page.event,
    'contoso_contact',
    'contact.ownerid',
    '1, me // test',
    'contoso_done',
    '1 // Yes',
  );
  assert.deepEqual(contact.search(), []);
  done.change(true);
  assert.deepEqual(contact.search(), [
    'contact: <filter type="or"><condition attribute="ownerid" operator="eq" value="1" /><condition attribute="ownerid" operator="eq-userid" /></filter>',
  ]);
});

const OPTION_SET = { 1: { text: 'Lawyer', value: 1 }, 2: { text: 'Notary', value: 2 } };
const TABLE_COLUMNS = new Map([
  ['role', { AttributeTypeName: 'picklist', OptionSet: OPTION_SET }],
  ['ownerid', { AttributeTypeName: 'owner' }],
  ['age', { AttributeTypeName: 'integer' }],
  ['name', { AttributeTypeName: 'string' }],
  ['tags', { AttributeTypeName: 'multiselectpicklist' }],
]);

test('a column that does not fit gives a message and no filter', async (context) => {
  context.mock.method(console, 'error', () => undefined);
  context.after(() => Reflect.deleteProperty(globalThis, 'Xrm'));
  withTable(() => Promise.resolve({ Attributes: TABLE_COLUMNS }));
  const cases: [string, string, RegExp | null][] = [
    ['role', '1, 2 // Lawyer, Notary', null],
    ['ownerid', 'me', null],
    ['age', '42', null],
    ['name', 'Smit', null],
    [
      'rol',
      '1',
      /filterLookupWhen for "contoso_contact": the table "contact" has no column "rol"\. Look up the logical name/,
    ],
    ['role', '3', /"3" is not a choice.*"1 \/\/ Lawyer", "2 \/\/ Notary"\./],
    ['ownerid', 'Kim', /needs the ID of a row.*filterLookupBy/],
    ['age', 'old', /"old" does not fit the number column "contact\.age"/],
    ['name', 'me', /does not fit the text column/],
    ['tags', '1', /a type that does not work here/],
  ];
  for (const [name, values, expected] of cases) {
    const contact = lookup(['contact']);
    const done = column('boolean', true);
    const page = form({ contoso_contact: contact.fake, contoso_done: done.fake });
    run(actions.filterLookupWhen, page.event, 'contoso_contact', name, values, 'contoso_done', '1');
    await settled();
    assert.equal(contact.search().length, expected ? 0 : 1, name);
    assert.equal(page.notifications.length, expected ? 1 : 0, page.notifications.join());
    assert.match(page.notifications.join(), expected ?? /^$/);
  }
});

test('two columns to compare must have the same type', async (context) => {
  context.mock.method(console, 'error', () => undefined);
  context.after(() => Reflect.deleteProperty(globalThis, 'Xrm'));
  withTable(() => Promise.resolve({ Attributes: TABLE_COLUMNS }));
  const contact = lookup(['contact']);
  const role = column('optionset', 100000001, TYPE_OPTIONS);
  const page = form({ contoso_contact: contact.fake, contoso_type: role.fake });
  run(actions.filterLookupBy, page.event, 'contoso_contact', 'role', 'contoso_type');
  await settled();
  assert.deepEqual([contact.search().length, page.notifications.length], [1, 0]);
  run(actions.filterLookupBy, page.event, 'contoso_contact', 'name', 'contoso_type');
  await settled();
  assert.equal(contact.search().length, 1);
  assert.match(page.notifications[0], /"contact\.name" is a text column, and "contoso_type" on/);
});

test('the filter still works when the platform cannot check the column', async (context) => {
  context.after(() => Reflect.deleteProperty(globalThis, 'Xrm'));
  withTable(() => Promise.reject(new Error('offline')));
  const contact = lookup(['contact']);
  const page = form({ contoso_contact: contact.fake, contoso_name: column('string', 'A').fake });
  run(actions.filterLookupBy, page.event, 'contoso_contact', 'name', 'contoso_name');
  await settled();
  assert.deepEqual([contact.search().length, page.notifications.length], [1, 0]);
});

test('a mistake in a filter tells how to fix it', (context) => {
  context.mock.method(console, 'error', () => undefined);
  const mistakesInFilters: [Rule, unknown[], RegExp][] = [
    [actions.filterLookupBy, ['contoso_contact', 'name', 'contoso_done'], /"account\.name"/],
    [actions.filterLookupBy, ['contoso_contact', 'lead.name', 'contoso_done'], /are account, con/],
    [actions.filterLookupBy, ['contoso_contact', 'contact.a b', 'contoso_done'], /logical name/],
    [actions.filterLookupBy, ['contoso_done', 'name', 'contoso_done'], /not the field of a lookup/],
    [actions.filterLookupBy, ['contoso_contact', 'contact.a'], /third value must be the logical/],
    [
      actions.filterLookupBy,
      ['contoso_contact', 'contact.a', 'contoso_date'],
      /a type that does not work/,
    ],
    [actions.filterLookupWhen, ['contoso_contact', 'contact.a', ''], /fourth value must be/],
    [
      actions.filterLookupWhen,
      ['contoso_contact', 'contact.a', '', 'contoso_done', '1'],
      /third value must be one or more/,
    ],
    [actions.filterOptionsWhen, ['contoso_contact', '1'], /not the field of a choice/],
  ];
  for (const [rule, parameters, expected] of mistakesInFilters) {
    const contact = lookup(['account', 'contact']);
    const page = form({
      contoso_contact: contact.fake,
      contoso_done: column('boolean', true, undefined, [field('contoso_done', 'a')]).fake,
      contoso_date: column('datetime', null).fake,
    });
    run(rule, page.event, ...parameters);
    assert.equal(page.notifications.length, 1, String(expected));
    assert.match(page.notifications[0], expected);
    assert.deepEqual(contact.search(), []);
  }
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

const formats: [string, string[], string[]][] = [
  [
    'iban',
    ['NL91ABNA0417164300', 'nl91 abna 0417 1643 00', 'DE89370400440532013000'],
    ['NL91ABNA0417164301', 'NL91ABNA041716430', 'ABNA0417164300', 'NL91-ABNA-0417-1643-00'],
  ],
  ['bic', ['ABNANL2A', 'DEUTDEFF500'], ['ABNANL2', 'ABNANL2A5']],
  ['vat', ['NL123456789B01', 'BE 0123.456.789', 'DE123456789'], ['123456789', 'N1']],
  [
    'email',
    ['kim@contoso.com', 'k.im+x@mail.contoso.co.uk'],
    ['kim@contoso', 'kim', 'a@b.nl;c@d.nl'],
  ],
  ['phone', ['+31 20 123 4567', '(020) 123-4567', '0201234567'], ['12345', 'call Kim', '+']],
  ['nl-postcode', ['1234 AB', '1234ab'], ['0234 AB', '1234 SS', '1234  AB', '1234']],
  ['nl-kvk', ['12345678'], ['1234567', '1234567a']],
  ['nl-bsn', ['111222333', '123456782'], ['123456789', '000000000', '12']],
  ['INV-####', ['INV-2027'], ['INV-202', 'inv-2027', 'INV-20271', 'INV-20a7']],
  ['@@.#', ['aB.1'], ['a1.1', 'aBx1']],
  ['P#### or Q#', ['P1234', 'Q1'], ['P1', 'Q1234', 'P1234 or Q1']],
  ['A-**', ['A-1b'], ['A-1', 'A-1-', 'B-12']],
  ['url', ['https://contoso.com/a?b=1'], ['contoso.com', 'ftp://contoso.com', 'https://a b']],
  ['regex: [PQ][0-9]{4,6}', ['P1234'], ['P123', 'xP1234', 'P12345678']],
  ['digits', ['0042'], ['4.2', '-1']],
  ['uk-postcode', ['SW1A 1AA', 'm11ae'], ['SW1A', '12345']],
  ['us-zip', ['98052', '98052-6399'], ['9805', '98052-']],
];

formats.forEach(([name, right, wrong]) => {
  test(`the format ${name}`, () => {
    const { isValid } = readFormat(name);
    right.forEach((value) => {
      assert.equal(isValid(value), true, value);
    });
    wrong.forEach((value) => {
      assert.equal(isValid(value), false, value);
    });
  });
});

test('a wrong format gives an error at the field until it is right or empty', () => {
  errors.length = 0;
  const iban = column('string', 'old', undefined, [field('contoso_iban', 'sec')], 'contoso_iban');
  const page = form({ contoso_iban: iban.fake });
  actions.checkFormat(page.event, 'contoso_iban // IBAN', 'IBAN');
  assert.deepEqual(errors, [], 'a saved value does not stop the user');
  iban.change('NL00');
  assert.match(errors.join(), /^contoso_iban: This is not a valid IBAN/);
  iban.change(null);
  assert.deepEqual(errors, []);
  iban.change('NL00');
  iban.change('NL91 ABNA 0417 1643 00');
  assert.deepEqual(errors, []);
  assert.deepEqual(page.notifications, []);
});

const tidied: [string, string, string][] = [
  ['iban', 'nl91 abna 0417 1643 00', 'NL91ABNA0417164300'],
  ['bic', 'abna nl 2a', 'ABNANL2A'],
  ['vat', 'BE 0123.456.789', 'BE0123456789'],
  ['nl-bsn', '111 222 333', '111222333'],
  ['nl-bsn', '10000008', '010000008'],
  ['nl-postcode', '1234ab', '1234 AB'],
  ['uk-postcode', 'm11ae', 'M1 1AE'],
  ['phone', '+31 20 123 4567', '+31 20 123 4567'],
  ['iban', 'nl00 abna', 'nl00 abna'],
];

tidied.forEach(([format, typed, saved]) => {
  test(`${typed} as ${format} is saved as ${saved}`, () => {
    const text = column('string', 'old', undefined, [field('contoso_text', 'sec')], 'contoso_text');
    const page = form({ contoso_text: text.fake });
    actions.checkFormat(page.event, 'contoso_text', format);
    text.change(typed);
    assert.equal(text.fake.getValue(), saved);
  });
});

test('a value that is already saved is not changed, also not after saving', () => {
  const typed = 'nl91 abna 0417 1643 00';
  const iban = column('string', typed, undefined, [field('contoso_iban', 'sec')], 'contoso_iban');
  const page = form({ contoso_iban: iban.fake });
  actions.checkFormat(page.event, 'contoso_iban', 'iban');
  assert.equal(iban.fake.getValue(), typed);
  iban.fake.fireOnChange();
  assert.equal(iban.fake.getValue(), typed);
});

test('the message of the maker is in the language of the user', () => {
  errors.length = 0;
  const code = column('string', null, undefined, [field('contoso_code', 'sec')], 'contoso_code');
  const page = form({ contoso_code: code.fake });
  actions.checkFormat(page.event, 'contoso_code', 'P-##', 'Use P-12 [1043] Gebruik P-12 // note');
  code.change('12');
  assert.deepEqual(errors, ['contoso_code: Gebruik P-12']);
  assert.equal(readFormat('P-##').message, 'Use the format P-##. # is a digit.');
  assert.match(readFormat('@#*').message, /# is a digit, @ is a letter, \* is a letter or digit/);
});

const formatMistakes: [string, unknown[], RegExp][] = [
  ['no format', ['contoso_code'], /the format "" must be iban, bic/],
  ['an unknown format', ['contoso_code', 'ibn'], /"ibn" must be .* a pattern such as INV-####/],
  ['a choice', ['contoso_type', 'iban'], /"contoso_type" is not a text column/],
  ['an unknown column', ['contoso_x', 'iban'], /"contoso_x" is not on this form/],
];

formatMistakes.forEach(([name, parameters, message]) => {
  test(`checkFormat tells what to change with ${name}`, () => {
    const code = column('string', '', undefined, [field('contoso_code', 'sec')], 'contoso_code');
    const type = column('optionset', null, TYPE_OPTIONS, [], 'contoso_type');
    const page = form({ contoso_code: code.fake, contoso_type: type.fake });
    actions.checkFormat(page.event, ...parameters);
    assert.match(page.notifications.join(), message);
  });
});

const AUTO_SAVE = 70;

test('requireYes stops saving and shows the error only then', () => {
  errors.length = 0;
  const agreed = column(
    'boolean',
    false,
    undefined,
    [field('contoso_agreed', 's')],
    'contoso_agreed',
  );
  const page = form({ contoso_agreed: agreed.fake });
  actions.requireYes(page.event, 'contoso_agreed', 'Agree first [1043] Ga akkoord');
  assert.deepEqual(errors, []);
  assert.equal(page.trySave(AUTO_SAVE), false);
  assert.deepEqual(errors, [], 'saving by itself shows nothing');
  assert.equal(page.trySave(), false);
  assert.deepEqual(errors, ['contoso_agreed: Ga akkoord']);
  agreed.change(true);
  assert.deepEqual(errors, []);
  assert.equal(page.trySave(), true);
});

test('checkTotal compares the parts with the total', () => {
  errors.length = 0;
  const total = column('decimal', 0.3, undefined, [field('contoso_total', 's')], 'contoso_total');
  const first = column('decimal', 0.1);
  const second = column('decimal', null);
  const page = form({ contoso_total: total.fake, a: first.fake, b: second.fake });
  actions.checkTotal(page.event, 'contoso_total', 'a, b', '{sum} / {total}: {difference}');
  assert.equal(page.trySave(), false);
  assert.deepEqual(errors, ['contoso_total: 0.1 / 0.3: 0.2']);
  second.change(0.2);
  assert.deepEqual(errors, [], '0.1 + 0.2 is 0.3');
  assert.equal(page.trySave(), true);
});

test('a draft does not have to be complete', () => {
  errors.length = 0;
  const type = column('optionset', 100000000, TYPE_OPTIONS);
  const agreed = column(
    'boolean',
    false,
    undefined,
    [field('contoso_agreed', 's')],
    'contoso_agreed',
  );
  const name = column('string', null);
  const optional = column('string', null);
  name.fake.setRequiredLevel('required');
  const page = form({
    contoso_type: type.fake,
    contoso_agreed: agreed.fake,
    name: name.fake,
    optional: optional.fake,
  });
  actions.requireYes(page.event, 'contoso_agreed');
  actions.allowDraftWhen(page.event, 'contoso_type', '100000000 // Draft');
  assert.equal(name.fake.getRequiredLevel(), 'recommended');
  assert.equal(page.trySave(), true);
  type.change(100000001);
  assert.equal(name.fake.getRequiredLevel(), 'required');
  assert.equal(optional.fake.getRequiredLevel(), 'none');
  assert.equal(page.trySave(), false);
  assert.equal(errors.length, 1);
  type.change(100000000);
  assert.deepEqual(errors, [], 'an error that is already there does not stop a draft');
  assert.equal(page.trySave(), true);
});

test('the user goes to the first error, and never gets stuck on a hidden field', () => {
  errors.length = 0;
  focused.length = 0;
  const type = column('optionset', 100000000, TYPE_OPTIONS);
  const agreed = column('boolean', false, undefined, [field('agreed', 'a'), field('agreed', 'b')]);
  const total = column('integer', 5, undefined, [field('total', 'b')], 'total');
  const page = form({ contoso_type: type.fake, agreed: agreed.fake, total: total.fake });
  actions.requireYes(page.event, 'agreed');
  actions.checkTotal(page.event, 'total', 'total, total');
  openTabs.add('tab_b');
  assert.equal(page.trySave(), false);
  assert.deepEqual(focused, ['b/agreed'], 'the field on the open tab, and only the first error');
  openTabs.clear();
  assert.equal(page.trySave(), false);
  assert.deepEqual(focused, ['b/agreed', 'a/agreed']);
  actions.showTabWhen(page.event, 'tab_financial', 'contoso_type', '100000000');
  hiddenPlaces.add('a').add('tab_b');
  type.change(100000001);
  assert.deepEqual(errors, [], 'a rule that hides the fields also takes the errors away');
  assert.equal(page.trySave(), true);
  hiddenPlaces.clear();
});

test('a condition can be filled in or empty, for every type of column', () => {
  const lookup = column('lookup', null, undefined, [], 'contoso_account');
  const type = column('optionset', null, TYPE_OPTIONS);
  const agreed = column('boolean', false);
  const page = form({
    contoso_account: lookup.fake,
    contoso_type: type.fake,
    contoso_agreed: agreed.fake,
  });
  const isShown = (...values: string[]) => {
    showTabWhen(page.event, 'tab_financial', ...values);
    return page.visible.get('tab_financial');
  };
  assert.equal(isShown('contoso_account', 'filled'), false);
  lookup.change([{ id: '1', entityType: 'account' }]);
  assert.equal(page.visible.get('tab_financial'), true);
  assert.equal(isShown('contoso_account', 'Empty // no account'), false);
  lookup.change([]);
  assert.equal(isShown('contoso_account', 'empty'), true);
  assert.equal(isShown('contoso_agreed', 'filled'), true, 'no is an answer');
  assert.equal(isShown('contoso_type', 'empty', '100000001 // Corporate'), true);
  type.change(100000001);
  assert.equal(page.visible.get('tab_financial'), true);
  type.change(100000002);
  assert.equal(page.visible.get('tab_financial'), false);
  assert.deepEqual(page.notifications, []);
  isShown('contoso_account', '1');
  isShown('contoso_x', 'filled');
  assert.match(page.notifications[0], /can only use "filled" or "empty"/);
  assert.match(page.notifications[1], /"contoso_x" is not on this form/);
});

const dates: [string, Date | null, Date | null][] = [
  ['contoso_start + 12 months - 1 day', new Date(2027, 0, 1), new Date(2027, 11, 31)],
  ['contoso_start + 1 month', new Date(2027, 0, 31), new Date(2027, 1, 28)],
  ['contoso_start - 1 year', new Date(2028, 1, 29), new Date(2027, 1, 28)],
  ['contoso_start+2 weeks', new Date(2027, 2, 20, 9, 30), new Date(2027, 3, 3, 9, 30)],
  ['contoso_start + 3', new Date(2027, 0, 30), new Date(2027, 1, 2)],
  ['contoso_start', new Date(2027, 0, 30), new Date(2027, 0, 30)],
  ['contoso_start + 1 day', null, null],
];

dates.forEach(([text, start, expected]) => {
  test(`${text} from ${start?.toDateString() ?? 'an empty column'}`, () => {
    const end = column('datetime', null, undefined, [], 'contoso_end');
    const page = form({ contoso_start: column('datetime', start).fake, contoso_end: end.fake });
    run(actions.setValue, page.save, 'contoso_end', text);
    assert.deepEqual(end.fake.getValue(), expected);
    assert.deepEqual(page.notifications, []);
  });
});

/** The form is in another window than the script, so it has its own kind of Date. */
const dateOfForm = (text: string) => runInNewContext(`new Date(${text})`) as Date;

test('a date of the form counts as a date, and an equal date starts nothing', () => {
  const start = column('datetime', dateOfForm('2027, 0, 1'), undefined, [], 'contoso_start');
  const end = column('datetime', dateOfForm('2027, 11, 31'), undefined, [], 'contoso_end');
  const page = form({ contoso_start: start.fake, contoso_end: end.fake });
  let changes = 0;
  end.fake.addOnChange(() => {
    changes += 1;
  });
  run(actions.setValue, page.save, 'contoso_end', 'contoso_start + 12 months - 1 day');
  assert.equal(changes, 0);
  run(actions.setValue, page.save, 'contoso_end', 'contoso_start + 1 day');
  assert.equal(Number(end.fake.getValue()), Number(new Date(2027, 0, 2)));
  assert.equal(changes, 1);
});

test('a mistake in a date tells how to write it', () => {
  const end = column('datetime', null, undefined, [], 'contoso_end');
  const page = form({ contoso_end: end.fake, contoso_note: column('string', 'x').fake });
  const wrong = ['tomorrow', 'today + 2 moons', 'contoso_note + 1 day', '+ 1 day'];
  wrong.forEach((text) => {
    run(actions.setValue, page.save, 'contoso_end', text);
    assert.match(
      page.notifications.splice(0).join(),
      /such as "today \+ 14" or "contoso_startdate/,
      text,
    );
  });
  assert.equal(end.fake.getValue(), null);
});

/** A table "contact" with one row, and the answer of the server under control. */
function withRow(type: string | null, row: () => unknown) {
  const queries: string[] = [];
  Object.defineProperty(globalThis, 'Xrm', {
    value: {
      Utility: {
        getEntityMetadata: () =>
          Promise.resolve({
            Attributes: new Map(type === null ? [] : [['source', { AttributeTypeName: type }]]),
          }),
      },
      WebApi: {
        retrieveRecord: (table: string, id: string, query: string) => {
          queries.push(`${table}(${id})${query}`);
          return Promise.resolve().then(row);
        },
      },
    },
    configurable: true,
  });
  return queries;
}

const KIM = [{ id: '{K}', name: 'Kim', entityType: 'contact' }];

/** Chooses Kim in the lookup, and gives the column that is filled in. */
async function choose(target: ReturnType<typeof column>, formType = 2) {
  const lookup = column(
    'lookup',
    null,
    undefined,
    [field('person', 'a', false, ['contact', 'account']), field('person', 'b', false, ['contact'])],
    'person',
  );
  const page = form({ person: lookup.fake, target: target.fake }, formType);
  lookup.fake.addOnChange(() => {
    run(actions.copyFromLookup, page.changeOf(lookup.fake), 'person', 'contact.source', 'target');
  });
  lookup.change(KIM);
  await settled();
  return { page, lookup };
}

const row = (value: unknown) => () => ({ source: value });
const copies: [string, string, unknown, unknown][] = [
  ['string', 'string', 'E-12', 'E-12'],
  ['decimal', 'money', 12.5, 12.5],
  ['optionset', 'picklist', 100000001, 100000001],
  ['multiselectoptionset', 'multiselectpicklist', '100000001,100000002', [100000001, 100000002]],
  ['boolean', 'boolean', false, false],
  ['datetime', 'datetime', '2027-01-31', new Date(2027, 0, 31)],
  ['datetime', 'datetime', '2027-01-31T10:00:00Z', new Date('2027-01-31T10:00:00Z')],
  ['string', 'string', null, null],
];

copies.forEach(([type, source, value, expected]) => {
  test(`${String(value)} of a ${source} column is copied to ${type}`, async (context) => {
    context.after(() => Reflect.deleteProperty(globalThis, 'Xrm'));
    const queries = withRow(source, row(value));
    const target = column(type, 'old', TYPE_OPTIONS, [], 'target');
    const { page, lookup } = await choose(target);
    assert.deepEqual(target.fake.getValue(), expected);
    assert.deepEqual(page.notifications, []);
    assert.deepEqual(queries, ['contact(K)?$select=source']);
    lookup.change([{ id: '{A}', name: 'A', entityType: 'account' }]);
    assert.equal(target.fake.getValue(), null, 'a row of another table has no such column');
  });
});

test('a lookup is copied with its name and table', async (context) => {
  context.after(() => Reflect.deleteProperty(globalThis, 'Xrm'));
  const answer = {
    _source_value: 'M',
    '_source_value@OData.Community.Display.V1.FormattedValue': 'Manager',
    '_source_value@Microsoft.Dynamics.CRM.lookuplogicalname': 'systemuser',
  };
  const queries = withRow('owner', () => answer);
  const fields = (table: string) => [field('target', 'a', false, [table])];
  const target = column('lookup', null, undefined, fields('systemuser'), 'target');
  await choose(target);
  assert.deepEqual(target.fake.getValue(), [
    { id: 'M', name: 'Manager', entityType: 'systemuser' },
  ]);
  assert.deepEqual(queries, ['contact(K)?$select=_source_value']);
  const { page } = await choose(column('lookup', null, undefined, fields('account'), 'target'));
  assert.match(page.notifications.join(), /cannot have a row of the table "systemuser"/);
});

test('only the last choice counts, and opening a record changes nothing', async (context) => {
  context.after(() => Reflect.deleteProperty(globalThis, 'Xrm'));
  const queries = withRow('string', row('E-12'));
  const target = column('string', 'Default', undefined, [], 'target');
  const fields = [field('person', 'a', false, ['contact'])];
  const lookup = column('lookup', KIM, undefined, fields, 'person');
  const columns = { person: lookup.fake, target: target.fake };
  const copy = (event: FormEvent) => {
    run(actions.copyFromLookup, event, 'person', 'source', 'target');
  };
  copy(form(columns, 2).event);
  assert.deepEqual(queries, [], 'an existing record');
  copy(form(columns, 1).event);
  lookup.change(null);
  await settled();
  assert.equal(target.fake.getValue(), 'Default', 'the user emptied the lookup while loading');
  copy(form(columns, 1).event);
  assert.equal(target.fake.getValue(), 'Default', 'a new record without a row');
});

const copyMistakes: [string, string | null, () => unknown, RegExp][] = [
  ['no column', null, row('x'), /the table "contact" has no column "source"/],
  ['another type', 'picklist', row(1), /"contact.source" is not a text column, but "target"/],
  ['a long text', 'string', row('x'.repeat(11)), /The column allows 10 characters/],
  [
    'no permission',
    'string',
    () => {
      throw new Error('Denied');
    },
    /could not be read.*"contact"\. Denied/,
  ],
];

copyMistakes.forEach(([name, type, answer, message]) => {
  test(`copyFromLookup tells what to change with ${name}`, async (context) => {
    context.mock.method(console, 'error', () => undefined);
    context.after(() => Reflect.deleteProperty(globalThis, 'Xrm'));
    withRow(type, answer);
    const target = column('string', 'old', undefined, [], 'target');
    target.fake.getMaxLength = () => 10;
    const { page } = await choose(target);
    assert.match(page.notifications.join(), message);
    assert.equal(target.fake.getValue(), 'old');
  });
});

test('copyFromLookup needs a lookup, and not On Save', () => {
  const person = column('lookup', null, undefined, [field('p', 'a', false, ['contact'])], 'person');
  const page = form({ person: person.fake, note: column('string', '').fake });
  run(actions.copyFromLookup, page.save, 'person', 'source', 'note');
  run(actions.copyFromLookup, page.event, 'note', 'source', 'note');
  assert.match(page.notifications[0], /On Change of the lookup/);
  assert.match(page.notifications[1], /"note" is not a lookup column/);
});

/** Without the last sign, which is the place of the stage. */
const STAGE_ID = '6f1c2d3e-0000-4000-8000-00000000000';

function processOf(active: string | null, processes = 1) {
  const stages = ['Draft', 'Approve'].map((name, index) => ({
    getName: () => name,
    getId: () => `{${STAGE_ID.toUpperCase()}${String(index)}}`,
  }));
  const handlers: (() => void)[] = [];
  const process: FormProcess = {
    getActiveProcess: () => ({ getStages: () => ({ get: () => stages }) }),
    getActiveStage: () => stages.find((stage) => stage.getName() === active) ?? null,
    getEnabledProcesses: (callback) => {
      callback(Object.fromEntries(Array.from({ length: processes }, (_, id) => [id, 'x'])));
    },
    addOnStageChange: (handler) => {
      handlers.push(handler);
    },
    addOnProcessStatusChange: () => undefined,
  };
  return {
    process,
    move: (name: string) => {
      active = name;
      handlers.forEach((handler) => {
        handler();
      });
    },
  };
}

test('a condition can be a stage of the process', () => {
  const { process, move } = processOf('Draft');
  const page = form({}, 2, {}, process);
  showTabWhen(page.event, 'tab_financial', 'process stage', `${STAGE_ID}1 // Approve`);
  showTabWhen(page.event, 'tab_general', 'Process stage', `${STAGE_ID}0 // Draft`);
  assert.equal(page.visible.get('tab_financial'), false);
  assert.equal(page.visible.get('tab_general'), true);
  move('Approve');
  assert.equal(page.visible.get('tab_financial'), true);
  assert.equal(page.visible.get('tab_general'), false);
});

test('an unknown stage gives a message, but not when it can be of another process', () => {
  const one = form({}, 2, {}, processOf('Draft').process);
  showTabWhen(one.event, 'tab_financial', 'process stage', `${STAGE_ID}9`);
  assert.match(one.notifications.join(), /no stage with this ID.*0 \/\/ Draft", .*1 \/\/ Approve"/);
  const two = form({}, 2, {}, processOf('Draft', 2).process);
  showTabWhen(two.event, 'tab_financial', 'process stage', `${STAGE_ID}9`);
  assert.deepEqual(two.notifications, []);
  const none = form({}, 2, {}, processOf(null).process);
  showTabWhen(none.event, 'tab_financial', 'process stage', `${STAGE_ID}0`);
  assert.equal(none.visible.get('tab_financial'), false);
  const { process } = processOf('Draft');
  const started = form({}, 2, {}, { ...process, getActiveProcess: () => null });
  showTabWhen(started.event, 'tab_financial', 'process stage', 'Approve');
  assert.match(started.notifications.join(), /Open a record where the process has started/);
});

const completeMistakes: [string, () => FormEvent, RegExp][] = [
  ['requireYes', () => mistakeEvent(actions.requireYes, 'name'), /"name" is not a yes\/no column/],
  ['checkTotal', () => mistakeEvent(actions.checkTotal, 'name', 'a, b'), /"name" is not a number/],
  ['one part', () => mistakeEvent(actions.checkTotal, 'a', 'b'), /two or more number columns/],
  [
    'no stages',
    () => mistakeEvent(actions.allowDraftWhen, 'process stage'),
    /at least one stage\. Use "6f1c/,
  ],
  [
    'the name of a stage',
    () => mistakeEvent(actions.allowDraftWhen, 'process stage', 'approve'),
    /must be the ID of a stage.*Use "6f1c2d3e-.*1 \/\/ Approve"\.$/,
  ],
];
let lastForm = form({});

function mistakeEvent(
  action: (event: FormEvent, ...parameters: unknown[]) => void,
  ...parameters: unknown[]
): FormEvent {
  lastForm = form(
    {
      name: column('string', '', undefined, [], 'name').fake,
      a: column('integer', 1, undefined, [], 'a').fake,
      b: column('integer', 1, undefined, [], 'b').fake,
    },
    2,
    {},
    processOf('Draft').process,
  );
  action(lastForm.event, ...parameters);
  return lastForm.event;
}

completeMistakes.forEach(([name, run, message]) => {
  test(`a mistake in ${name} tells what to change`, () => {
    run();
    assert.match(lastForm.notifications.join(), message);
  });
});

/** Expressions where the small regex must do the same as the regex of JavaScript. */
const SAME = [
  /^(?:[PQ]\d{4,6})$/,
  /^(?:(?:ab|a)(?:c|bcd)?d*)$/,
  /^(?:[^a-c\s]+-?)$/,
  /^(?:\w{2,3}\.?\w*)$/,
  /^(?:a?b*c+|\[x\])$/,
  /^(?:.{0,2}[\d.-]*)$/,
  /^(?:\D\S\W?)$/,
];

test('the small regex gives the same result as the regex of JavaScript', () => {
  const signs = ['a', 'b', 'c', 'd', 'P', '1', '2', '.', '-', ' ', '[', 'x', ']'];
  let seed = 7;
  const next = (max: number) => {
    seed = (seed * 48271) % 2147483647;
    return seed % max;
  };
  const texts = Array.from({ length: 4000 }, () =>
    Array.from({ length: next(7) }, () =>
      signs.slice(next(signs.length)).slice(0, 1).join(''),
    ).join(''),
  ).concat(['P1234', 'P123456', 'abcd', 'abbcddd', 'ab.cd.1', 'bbbccc', '[x]']);
  SAME.forEach((expression) => {
    const fits = safeRegex(expression.source.slice(4, -2));
    texts.forEach((text) => {
      assert.equal(fits(text), expression.test(text), `${expression.source} with "${text}"`);
    });
  });
});

test('an expression that makes a normal regex hang is still fast', () => {
  const text = `${'a'.repeat(900)}!`;
  const start = Date.now();
  ['(a+)+', '(a|a)*', '(a|aa)+', '(a*)*b', '(.*a){20}', '([a-z]+)*[a-z]+'].forEach((source) => {
    assert.equal(safeRegex(source)(text), false, source);
  });
  assert.ok(Date.now() - start < 3000, `${String(Date.now() - start)} ms`);
});

const regexMistakes: [string, RegExp][] = [
  ['[a', /a "\]" is missing/],
  ['(a', /a "\)" is missing/],
  ['a)', /a "\)" too many/],
  ['*a', /nothing before "\*"/],
  ['a**', /"\*" cannot follow another repeat/],
  ['a+?', /"\?" cannot follow another repeat/],
  ['a{x}', /write a repeat as/],
  ['a{3', /write a repeat as/],
  ['a{3,2}', /first number is higher/],
  ['a{9999}', /at most 1000/],
  ['(?=a)b', /only possible as/],
  ['(a)\\1', /"\\1" is not possible/],
  ['[z-a]', /"z-a" is not a range/],
  ['((a+)+)+', /too many repeats inside each other/],
  ['a^b', /"\^" is not needed/],
];

regexMistakes.forEach(([source, message]) => {
  test(`the regex ${source} tells what is wrong`, () => {
    assert.throws(() => safeRegex(source), message);
  });
});

test('^ and $ around a regex are allowed', () => {
  assert.equal(safeRegex('^ab$')('ab'), true);
  assert.equal(safeRegex('')(''), true);
});
