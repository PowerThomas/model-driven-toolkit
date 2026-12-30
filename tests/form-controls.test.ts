import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Buttons, ButtonsProps } from '../form-controls/ChoiceButtons/Buttons';
import {
  equalColumns,
  isMultipleChoice,
  readOptions,
  readSelection,
  select,
  textOn,
  withKnownColors,
} from '../form-controls/ChoiceButtons/selection';

const OPTIONS = [
  { Value: -1, Label: '' },
  { Value: 1, Label: 'Low', Color: '#0E700E' },
  { Value: 2, Label: 'High', Color: '#F7630C' },
  { Value: 3, Label: 'Old', IsHidden: true },
];

const optional = { isMultiple: false, isRequired: false };

test('the options keep their order and color, without the empty one', () => {
  assert.deepEqual(readOptions({ raw: null, attributes: { Options: OPTIONS } }, true), [
    { value: 1, label: 'Low', color: '#0E700E' },
    { value: 2, label: 'High', color: '#F7630C' },
  ]);
  assert.deepEqual(readOptions({ raw: null, attributes: { Options: OPTIONS } }, false)[0], {
    value: 1,
    label: 'Low',
  });
  assert.deepEqual(readOptions({ raw: null }, true), []);
});

test('an option that comes back without its color gets it again', () => {
  const known = new Map<number, string>();
  const low = { value: 1, label: 'Low' };
  withKnownColors([{ ...low, color: '#0E700E' }], known);
  assert.deepEqual(withKnownColors([low, { value: 2, label: 'High' }], known), [
    { ...low, color: '#0E700E' },
    { value: 2, label: 'High' },
  ]);
  assert.deepEqual(withKnownColors([{ ...low, color: '#FFFFFF' }], known)[0].color, '#FFFFFF');
});

test('a hidden option only shows when it is the current value', () => {
  const labels = (raw: number | number[]) =>
    readOptions({ raw, attributes: { Options: OPTIONS } }, true).map((option) => option.label);
  assert.deepEqual(labels(3), ['Low', 'High', 'Old']);
  assert.deepEqual(labels([1, 3]), ['Low', 'High', 'Old']);
  assert.deepEqual(labels(1), ['Low', 'High']);
});

test('a choices column is recognized on a form and on a page', () => {
  assert.equal(isMultipleChoice({ raw: null, attributes: { Type: 'multiselectpicklist' } }), true);
  assert.equal(isMultipleChoice({ raw: null, type: 'MultiSelectOptionSet' }), true);
  assert.equal(isMultipleChoice({ raw: [1] }), true);
  assert.equal(isMultipleChoice({ raw: 1, attributes: { Type: 'picklist' } }), false);
});

test('one choice replaces the other and can be emptied when the column is optional', () => {
  assert.deepEqual(select([1], 2, optional), [2]);
  assert.deepEqual(select([1], 1, optional), []);
  assert.deepEqual(select([1], 1, { ...optional, isRequired: true }), [1]);
});

test('several choices are added and removed one by one', () => {
  const multiple = { isMultiple: true, isRequired: true };
  assert.deepEqual(select([1], 2, multiple), [1, 2]);
  assert.deepEqual(select([1, 2], 1, multiple), [2]);
  assert.deepEqual(readSelection(undefined), []);
});

test('the text stays readable on every color', () => {
  assert.equal(textOn('#0E700E'), '#ffffff');
  assert.equal(textOn('#F7630C'), '#242424');
});

const markup = (props: Partial<ButtonsProps>) =>
  renderToStaticMarkup(
    createElement(Buttons, {
      label: 'Priority',
      options: [
        { value: 1, label: 'Low' },
        { value: 2, label: 'High', color: '#F7630C' },
      ],
      selection: [2],
      ...optional,
      isDisabled: false,
      isVertical: false,
      isFullWidth: false,
      isHidden: false,
      onChange: () => undefined,
      ...props,
    }),
  );

test('with the full width, the columns are equal and fit the longest text', () => {
  const columns = equalColumns([
    { value: 1, label: 'Low' },
    { value: 2, label: 'Critical' },
  ]);
  assert.equal(columns, 'repeat(auto-fit, minmax(min(100%, calc(8ch + 56px)), 1fr))');
  assert.match(markup({ isFullWidth: true }), /grid-template-columns:repeat/);
  assert.doesNotMatch(markup({ isFullWidth: true, isVertical: true }), /grid-template-columns/);
});

test('a screen reader hears radio buttons for one choice and checkboxes for several', () => {
  const single = markup({});
  assert.match(single, /role="radiogroup" aria-required="false" aria-label="Priority"/);
  assert.equal(single.match(/role="radio"/g)?.length, 2);
  assert.equal(single.match(/aria-checked="true"/g)?.length, 1);
  assert.equal(single.match(/tabindex="0"/gi)?.length, 1);
  assert.match(markup({ isRequired: true }), /aria-required="true"/);
  const several = markup({ isMultiple: true });
  assert.match(several, /role="group"/);
  assert.equal(several.match(/role="checkbox"/g)?.length, 2);
  assert.equal(several.match(/aria-checked="true"/g)?.length, 1);
});

test('a column that the user may not read does not look empty', () => {
  assert.equal(markup({ isHidden: true }), '<span role="group" aria-label="Priority">***</span>');
});

test('a locked column cannot be changed', () => {
  assert.equal(markup({ isDisabled: true }).match(/ disabled=""/g)?.length, 2);
});
