import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import {
  commandActionsBadge,
  countOf,
  customPageControlsBadge,
  formActionsBadge,
} from './module-badges.mjs';
import {
  commandActionsReference,
  controlsReference,
  formActionsReference,
  parameterText,
  readCatalog,
  readCommandCatalog,
  readControls,
} from './skill-references.mjs';

const OUTDATED = 'Run npm run write:skill and commit the result.';

test('the skill references match the catalog and the manifests', () => {
  assert.equal(
    readFileSync('skills/model-driven-toolkit/references/form-actions.md', 'utf8'),
    formActionsReference(readCatalog()),
    OUTDATED,
  );
  assert.equal(
    readFileSync('skills/model-driven-toolkit/references/command-actions.md', 'utf8'),
    commandActionsReference(readCommandCatalog()),
    OUTDATED,
  );
  assert.equal(
    readFileSync('skills/model-driven-toolkit/references/controls.md', 'utf8'),
    controlsReference(readControls()),
    OUTDATED,
  );
});

test('every example fits the parameters of its action', () => {
  for (const action of readCatalog().actions) {
    const required = action.parameters.length;
    for (const example of action.examples) {
      assert.ok(example.parameters.length >= required, example.sentence);
      for (const value of example.parameters.slice(required - 1)) {
        assert.match(value, /^\d+ \/\/ \S/);
      }
    }
  }
});

test('parameters are written in straight quotes', () => {
  assert.equal(parameterText(['tab_a', '1 Yes']), '"tab_a", "1 Yes"');
});

test('each solution contains the script that its catalog names', () => {
  const modules = [
    {
      library: readCatalog().library,
      solution: readFileSync('form-actions/solution/src/Other/Solution.xml', 'utf8'),
      resource: readFileSync(
        'form-actions/solution/src/WebResources/mdt_/formactions.js.data.xml',
        'utf8',
      ),
    },
    {
      library: readCommandCatalog().library,
      solution: readFileSync('command-actions/solution/src/Other/Solution.xml', 'utf8'),
      resource: readFileSync(
        'command-actions/solution/src/WebResources/mdt_/commandactions.js.data.xml',
        'utf8',
      ),
    },
  ];
  for (const { library, solution, resource } of modules) {
    assert.ok(solution.includes(`schemaName="${library}"`));
    assert.ok(resource.includes(`<Name>${library}</Name>`));
  }
});

test('the badges show the current number of controls and functions', () => {
  const badges = [
    [readFileSync('docs/images/badge-custom-page-controls.svg', 'utf8'), customPageControlsBadge()],
    [readFileSync('docs/images/badge-form-actions.svg', 'utf8'), formActionsBadge()],
    [readFileSync('docs/images/badge-command-actions.svg', 'utf8'), commandActionsBadge()],
  ];
  for (const [committed, current] of badges) {
    assert.equal(committed, current, OUTDATED);
  }
  assert.equal(countOf(1, 'function'), '1 function');
  assert.equal(countOf(2, 'function'), '2 functions');
});
