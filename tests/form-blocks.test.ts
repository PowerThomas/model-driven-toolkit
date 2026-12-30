import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import type { FormColumn } from '../core/form/form';
import type { HostForm } from '../core/host/host-form';
import { readEmptyState, readMessageBar } from '../form-blocks/block-text';
import { isOwnForm } from '../form-blocks/own-form';
import { readStepSettings, stepList } from '../form-blocks/step-list';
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
  const [messageBar, emptyState, stepper] = blocks;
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
});

test('a block only uses the form of its own record', () => {
  const form = (id: string): HostForm => ({
    data: { entity: { getEntityName: () => 'contoso_order', getId: () => id }, addOnLoad: () => 0 },
    getAttribute: () => null,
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
