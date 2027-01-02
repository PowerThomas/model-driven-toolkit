import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import type { FormColumn } from '../core/form/form';
import type { HostColumn, HostForm, HostItem, HostSection } from '../core/host/host-form';
import { Accordion, startsOpen } from '../form-blocks/accordion';
import { readEmptyState, readMessageBar } from '../form-blocks/block-text';
import { readDivider } from '../form-blocks/divider';
import { keyFigures, readKeyFigures } from '../form-blocks/key-figures';
import { isOwnForm } from '../form-blocks/own-form';
import { progressParts, readProgress } from '../form-blocks/progress';
import { readStepSettings, stepList } from '../form-blocks/step-list';
import { fittingTabs, readTabList, TabList } from '../form-blocks/tab-list';
import { readTheme } from '../form-blocks/theme';

const PHASES = [
  { text: '', value: -1 },
  { text: 'Draft', value: 100000000 },
  { text: 'In review', value: 100000001 },
  { text: 'Approved', value: 100000002 },
  { text: 'Rejected', value: 100000003 },
];

const phase = (value: number | null): FormColumn => ({
  getAttributeType: () => 'optionset',
  getValue: () => value,
  getOptions: () => PHASES,
  addOnChange: () => undefined,
});

test('the steps are the options of the column', () => {
  assert.deepEqual(stepList(phase(100000001), []), {
    steps: ['Draft', 'In review', 'Approved', 'Rejected'],
    current: 1,
  });
  assert.equal(stepList(phase(null), []).current, -1);
});

test('a value that is not a step is shown separately', () => {
  const { column, values } = readStepSettings(
    'contoso_phase | 100000000, 100000001, 100000002 // Draft, In review, Approved',
  );
  assert.equal(column, 'contoso_phase');
  assert.deepEqual(stepList(phase(100000003), values), {
    steps: ['Draft', 'In review', 'Approved'],
    current: -1,
    outside: 'Rejected',
  });
});

test('a mistake in the steps says how to write it', () => {
  assert.throws(() => readStepSettings(''), /logical name of a choice column/);
  assert.throws(() => readStepSettings('Phase of order'), /logical name of a choice column/);
  assert.throws(() => stepList(phase(null), ['5']), /no choice with the number 5/);
});

test('a message bar has an intent, a title and a body', () => {
  assert.deepEqual(readMessageBar('info | Save first. | Then add lines. // orders', '1033'), {
    intent: 'info',
    untilSaved: false,
    title: 'Save first.',
    body: ['Then add lines.'],
  });
  assert.deepEqual(readMessageBar('warning||Only a body', '').body, ['Only a body']);
  assert.deepEqual(readMessageBar('error|A|1 | 2', '').body, ['1 | 2']);
});

test('an empty state has a title and a body', () => {
  assert.deepEqual(readEmptyState('No lines yet | Save the order first. | until saved', ''), {
    untilSaved: true,
    title: 'No lines yet',
    body: ['Save the order first.'],
  });
  assert.equal(readEmptyState('No lines yet', '').untilSaved, false);
  assert.throws(() => readEmptyState('until saved', ''), /add a title or a body/);
});

test('a block can have more than one line, each with a note', () => {
  const data = 'info // intent\n| Save first // title\n\n| Then add lines.\n| until saved';
  assert.deepEqual(readMessageBar(data, ''), {
    intent: 'info',
    untilSaved: true,
    title: 'Save first',
    body: ['Then add lines.'],
  });
});

test('a block follows the language of the user', () => {
  const data =
    'info | Save first | Then add lines. | until saved [1043] Sla eerst op | Voeg dan regels toe.';
  const dutch = readMessageBar(data, '1043');
  assert.equal(dutch.title, 'Sla eerst op');
  assert.deepEqual(dutch.body, ['Voeg dan regels toe.']);
  assert.equal(dutch.untilSaved, true);
  assert.equal(readMessageBar(data, '1033').title, 'Save first');
  assert.equal(readMessageBar(data, '1031').title, 'Save first');
});

test('only a safe web address becomes a link', () => {
  const body = (text: string) => readMessageBar(`info|A|${text}`, '').body;
  assert.deepEqual(body('See [the guide](https://contoso.com/a?b=1).'), [
    'See ',
    { text: 'the guide', url: 'https://contoso.com/a?b=1' },
    '.',
  ]);
  const code = 'See [this](javascript:alert) <b>now</b>';
  assert.deepEqual(body(code), [code]);
});

test('a mistake in a message bar says how to write it', () => {
  assert.throws(() => readMessageBar('', ''), /must be info, success, warning or error/);
  assert.throws(() => readMessageBar('Save the order', ''), /"Save the order" must be info/);
  assert.throws(() => readMessageBar('info', ''), /add a title or a body/);
});

test('the theme gives the color and font of the app', () => {
  const theme = (attributes: string) =>
    readTheme(
      `<?xml version="1.0"?>\n<CustomTheme\n  ${attributes}\n><AppHeaderColors /></CustomTheme>`,
    );
  assert.deepEqual(theme(`basePaletteColor="#742774" font="'Verdana', sans-serif"`), {
    brand: '#742774',
    font: "'Verdana', sans-serif",
  });
  assert.deepEqual(theme('basePaletteColor="#742774" primary="#0c6b0c"'), { brand: '#0c6b0c' });
  assert.deepEqual(theme('basePaletteColor="#00FF00" lockPrimary="true"'), { brand: '#00FF00' });
  assert.match(theme('basePaletteColor="#00FF00"').brand ?? '', /^#00[4-9a-f]{2}00$/);
  assert.deepEqual(theme('basePaletteColor="green"'), {});
  assert.deepEqual(readTheme('<html></html>'), {});
});

test('every example in the catalog is a valid parameter', () => {
  const { blocks } = JSON.parse(readFileSync('form-blocks/catalog.json', 'utf8')) as {
    blocks: { name: string; examples: { data: string }[] }[];
  };
  const [messageBar, emptyState, stepper, accordion, tabList, progress, figures, divider] = blocks;
  messageBar.examples.forEach(({ data }) => {
    assert.ok(readMessageBar(data, '1033').title);
  });
  emptyState.examples.forEach(({ data }) => {
    assert.ok(readEmptyState(data, '1033').title);
  });
  stepper.examples.forEach(({ data }) => {
    const settings = readStepSettings(data);
    assert.ok(stepList(phase(100000001), settings.values).steps.length > 0);
  });
  accordion.examples.forEach(({ data }) => {
    assert.doesNotThrow(() => startsOpen(data));
  });
  tabList.examples.forEach(({ data }) => {
    assert.equal(readTabList(data, '1033').tabs.length, 2);
  });
  progress.examples.forEach(({ data }) => {
    assert.ok(readProgress(data).parts.length > 0);
  });
  figures.examples.forEach(({ data }) => {
    assert.ok(readKeyFigures(data, '1033').length > 1);
  });
  divider.examples.forEach(({ data }) => {
    assert.equal(readDivider(data, '1033'), 'Contact details');
  });
});

test('a block only uses the form of its own record', () => {
  const form = (id: string): HostForm => ({
    data: {
      entity: {
        getEntityName: () => 'contoso_order',
        getId: () => id,
        addOnSave: () => 0,
        removeOnSave: () => 0,
      },
      addOnLoad: () => 0,
      removeOnLoad: () => 0,
    },
    ui: { tabs: { get: () => [] } },
    getAttribute: () => [] as never,
    getControl: () => [],
  });
  assert.ok(isOwnForm(form('{507A1625-0000}'), 'contoso_order', '507a1625-0000'));
  assert.ok(isOwnForm(form('{507A1625-0000}'), 'contoso_order', '{507A1625-0000}'));
  assert.ok(isOwnForm(form(''), 'contoso_order', ''));
  assert.ok(isOwnForm(form('{507A1625-0000}'), '', ''));
  // A form in a side pane, next to another record or a list.
  assert.ok(!isOwnForm(form('{CCB4FE38-0000}'), 'contoso_order', '507a1625-0000'));
  assert.ok(!isOwnForm(form('{CCB4FE38-0000}'), 'contoso_order', ''));
  assert.ok(!isOwnForm(form(''), 'contoso_line', ''));
});

test('an accordion starts open or closed', () => {
  assert.equal(startsOpen('closed // rarely used'), false);
  assert.equal(startsOpen('Open'), true);
  assert.equal(startsOpen(''), true);
  assert.throws(() => startsOpen('Delivery | closed'), /must be open or closed/);
});

function formWithSections(level = 'none') {
  const state = {
    visible: new Map<string, boolean>(),
    level,
    value: null as unknown,
    focused: 0,
    tabFocused: 0,
    field: true,
  };
  const column = {
    getName: () => 'contoso_street',
    controls: { get: () => [] },
    getAttributeType: () => 'string',
    getValue: () => state.value,
    getRequiredLevel: () => state.level,
    addOnChange: () => undefined,
    removeOnChange: () => undefined,
  };
  const section = (name: string): HostSection => ({
    getName: () => name,
    getLabel: () => name,
    getVisible: () => state.visible.get(name) ?? true,
    setVisible: (isVisible) => state.visible.set(name, isVisible),
    getParent: () => ({ setFocus: () => (state.tabFocused += 1) }),
    controls: {
      get: () => [
        {
          getName: () => 'contoso_street',
          getLabel: () => 'Street',
          getControlType: () => 'standard',
          getVisible: () => state.field,
          setVisible: (isVisible) => {
            state.field = isVisible;
          },
          getParent: () => null,
          setFocus: () => (state.focused += 1),
          getAttribute: () => column,
        },
      ],
    },
  });
  const title = section('sec_title');
  const second = { ...section('sec_b'), controls: { get: () => [] } };
  const first = section('sec_a');
  const sections = [title, first, second];
  const form: HostForm = {
    data: {
      entity: {
        getEntityName: () => 'contoso_order',
        getId: () => '',
        addOnSave: () => undefined,
        removeOnSave: () => undefined,
      },
      addOnLoad: () => undefined,
      removeOnLoad: () => undefined,
    },
    ui: { tabs: { get: () => [{ sections: { get: () => sections } }] } },
    getAttribute: () => [] as never,
    getControl: () => [],
  };
  const block: HostItem = {
    getName: () => 'WebResource_title',
    getLabel: () => '',
    getControlType: () => 'webresource',
    getVisible: () => true,
    setVisible: () => assert.fail('the title stays'),
    getParent: () => first,
  };
  const open = () => {
    const section = { ...first, controls: { get: () => [block, ...first.controls.get()] } };
    return new Accordion(form, block, section, false);
  };
  const openFields = () =>
    new TabList(form, first, readTabList('Second: sec_b | First: contoso_street', '').tabs);
  const openTabs = (data = 'Second: sec_b | First: sec_a') =>
    new TabList(form, title, readTabList(data, '').tabs);
  return { state, form, open, openTabs, openFields };
}

function withStorage(run: () => void) {
  const items = new Map<string, string>();
  const value = {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, item: string) => items.set(key, item),
  };
  Object.defineProperty(globalThis, 'sessionStorage', { value, configurable: true });
  try {
    run();
  } finally {
    Reflect.deleteProperty(globalThis, 'sessionStorage');
  }
}

test('an accordion hides the rest of its section and remembers it', () => {
  withStorage(() => {
    const { state, open } = formWithSections();
    const accordion = open();
    assert.equal(state.field, false);
    accordion.toggle();
    assert.equal(accordion.opened, true);
    assert.equal(state.field, true);
    assert.equal(open().opened, true);
  });
});

test('a section with an empty required column stays open', () => {
  const { state, open } = formWithSections('required');
  const accordion = open();
  assert.equal(accordion.opened, true);
  accordion.toggle();
  assert.equal(accordion.opened, true);
  assert.equal(state.focused, 1);
  state.value = 'Main Street 12';
  accordion.toggle();
  assert.equal(state.field, false);
  state.value = '';
  accordion.update();
  assert.equal(state.field, true);
});

test('an accordion leaves a field that a rule hides', () => {
  const { state, open } = formWithSections('required');
  state.field = false;
  const accordion = open();
  assert.equal(accordion.opened, false);
  accordion.toggle();
  assert.equal(state.field, false);
  accordion.toggle();
  // The rule shows the field again while the section is closed.
  state.level = 'none';
  state.field = true;
  accordion.update();
  assert.equal(state.field, false);
  accordion.toggle();
  assert.equal(state.field, true);
});

test('an accordion that stops leaves the fields as the rules want them', () => {
  const { state, open } = formWithSections();
  const accordion = open();
  assert.equal(state.field, false);
  accordion.release();
  assert.equal(state.field, true);
  assert.equal(accordion.opened, false);
});

test('a tab list has two or more tabs, each with its own sections', () => {
  const data = 'Address: sec_a | Invoice: sec_b, sec_c [1043] Adres | Factuur';
  assert.deepEqual(readTabList(data, '1033').tabs, [
    { title: 'Address', names: ['sec_a'] },
    { title: 'Invoice', names: ['sec_b', 'sec_c'] },
  ]);
  assert.deepEqual(
    readTabList(data, '1043').tabs.map((tab) => tab.title),
    ['Adres', 'Factuur'],
  );
  assert.throws(() => readTabList('', ''), /a title, a colon and the names/);
  assert.throws(() => readTabList('Address: sec_a', ''), /at least two tabs/);
  assert.throws(() => readTabList('Address | sec_a', ''), /"Address" must be a title/);
  assert.throws(() => readTabList('A: sec_a | B: sec_a', ''), /"sec_a" is there twice/);
});

test('a tab list shows the sections of one tab and remembers it', () => {
  withStorage(() => {
    const { state, openTabs } = formWithSections();
    const tabs = openTabs();
    assert.deepEqual([state.visible.get('sec_a'), state.visible.get('sec_b')], [false, true]);
    tabs.select(1);
    assert.deepEqual([state.visible.get('sec_a'), state.visible.get('sec_b')], [true, false]);
    assert.equal(openTabs().selected, 1);
  });
});

test('saving goes to the tab with an empty required column', () => {
  const { state, openTabs } = formWithSections('required');
  const tabs = openTabs();
  const save = (mode: number) => {
    let isStopped = false;
    const preventDefault = () => {
      isStopped = true;
    };
    tabs.checkSave({ getEventArgs: () => ({ getSaveMode: () => mode, preventDefault }) });
    return isStopped;
  };
  assert.equal(tabs.isIncomplete(1), true);
  assert.equal(save(70), true);
  assert.equal(tabs.selected, 0);
  assert.equal(save(1), true);
  assert.equal(tabs.selected, 1);
  assert.deepEqual([state.tabFocused, state.focused], [1, 1]);
  state.value = 'Main Street 12';
  tabs.select(0);
  assert.equal(save(1), false);
});

test('a mistake in the sections of a tab list says how to fix it', () => {
  const { openTabs } = formWithSections();
  assert.throws(() => openTabs('A: sec_a | B: sec_c'), /sections on this form are .*"sec_a"/);
  assert.throws(() => openTabs('A: sec_a | B: sec_title'), /cannot hide it/);
});

test('a tab list can have pills or be vertical', () => {
  const look = (words: string) => {
    const { tabs, isPills, isVertical } = readTabList(`A: sec_a | B: sec_b${words}`, '');
    return [tabs.length, isPills, isVertical];
  };
  assert.deepEqual(look(''), [2, false, false]);
  assert.deepEqual(look(' | pills'), [2, true, false]);
  assert.deepEqual(look(' | pills | vertical'), [2, true, true]);
  assert.throws(() => look(' | round'), /"round" must be .* pills or vertical/);
});

test('tabs that do not fit go in the menu, except the selected one', () => {
  const places = (selected: number, available: number) => [
    ...fittingTabs([100, 100, 100], selected, available, 40),
  ];
  assert.deepEqual(places(0, 300), [0, 1, 2]);
  assert.deepEqual(places(0, 299), [0, 1]);
  assert.deepEqual(places(2, 299), [2, 0]);
  assert.deepEqual(places(2, 100), [2]);
});

test('a tab list can show columns of its own section', () => {
  const { state, openFields } = formWithSections();
  const tabs = openFields();
  assert.deepEqual([state.field, state.visible.get('sec_b')], [false, true]);
  tabs.select(1);
  assert.deepEqual([state.field, state.visible.get('sec_b')], [true, false]);
  tabs.select(0);
  tabs.release();
  assert.equal(state.field, true);
  // A rule hides the field, so the tab does not show it.
  state.field = false;
  tabs.select(1);
  assert.equal(state.field, false);
});

/** A form with only values. */
function formWithValues(values: Record<string, unknown>, options?: FormColumn['getOptions']) {
  const { form } = formWithSections();
  const columns = new Map(
    Object.entries(values).map(([name, value]) => {
      const field = { getLabel: () => `Label of ${name}` } as HostItem;
      const column: HostColumn = {
        getName: () => name,
        getAttributeType: () => 'any',
        getValue: () => value,
        getRequiredLevel: () => 'none',
        addOnChange: () => undefined,
        removeOnChange: () => undefined,
        controls: { get: () => [field] },
        ...(options && { getOptions: options }),
      };
      return [name, column];
    }),
  );
  return { ...form, getAttribute: (name: string) => columns.get(name) ?? null } as HostForm;
}

test('a progress bar divides the maximum over its columns', () => {
  const form = formWithValues({ paid: 50, open: 25, late: null, total: 200, note: 'x' });
  const percents = (data: string) =>
    progressParts(form, readProgress(data)).map(({ percent }) => percent);
  assert.deepEqual(percents('paid | 100'), [50]);
  assert.deepEqual(percents('paid: success, open, late | total'), [25, 12.5, 0]);
  assert.deepEqual(percents('paid, open'), [(50 / 75) * 100, (25 / 75) * 100]);
  assert.deepEqual(percents('paid, open | 10'), [(50 / 75) * 100, (25 / 75) * 100]);
  assert.deepEqual(progressParts(form, readProgress('paid: success | 100')), [
    { name: 'Label of paid', text: '50', color: 'success', percent: 50 },
  ]);
  assert.throws(() => percents('missing | 100'), /"missing" is not on this form/);
  assert.throws(() => percents('note | 100'), /"note" is not a number column/);
});

test('a mistake in a progress bar says how to write it', () => {
  assert.throws(() => readProgress(''), /logical name of a number column/);
  assert.throws(() => readProgress('paid'), /add the maximum .* paid \| 100/);
  assert.throws(() => readProgress('paid: green | 100'), /"green" must be brand, success/);
  assert.throws(() => readProgress('Paid amount | 100'), /"Paid amount" must be the logical name/);
  assert.throws(() => readProgress('paid | 100 | 200'), /one number or one column/);
});

test('key figures show every kind of column as text', () => {
  const owner = [{ id: '1', name: 'Alex', entityType: 'systemuser' }];
  const form = formWithValues({ orders: 12, owner, title: 'Chairs', empty: null });
  const settings = readKeyFigures('orders: Open: now | owner | title | empty', '');
  assert.deepEqual(
    keyFigures(form, settings).map(({ value, note }) => [value, note]),
    [
      ['12', 'Open: now'],
      ['Alex', ''],
      ['Chairs', ''],
      ['---', ''],
    ],
  );
  // The form is in another window than the block, so it has its own kind of Date.
  const dates = formWithValues({ start: runInNewContext('new Date(2027, 0, 31)') });
  assert.equal(
    keyFigures(dates, readKeyFigures('start', ''))[0].value,
    new Date(2027, 0, 31).toLocaleDateString(),
  );
  const phases = formWithValues({ phase: 100000001, phases: [100000000, 100000002] }, () => PHASES);
  assert.deepEqual(
    keyFigures(phases, readKeyFigures('phase | phases', '')).map(({ value }) => value),
    ['In review', 'Draft, Approved'],
  );
  assert.equal(readKeyFigures('orders: Now [1043] Nu', '1043')[0].note, 'Nu');
  assert.throws(() => readKeyFigures('Open orders', ''), /start with the logical name/);
});

test('a divider has a text or only a line', () => {
  assert.equal(readDivider('', ''), '');
  assert.equal(readDivider('Contact // people [1043] Contact', ''), 'Contact');
  assert.equal(readDivider('Contact details [1043] Contactgegevens', '1043'), 'Contactgegevens');
});
