import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import {
  commandActionsBadge,
  countOf,
  customPageControlsBadge,
  formActionsBadge,
  formBlocksBadge,
  formControlsBadge,
  pageTemplatesBadge,
} from './module-badges.mjs';
import {
  commandActionsReference,
  controlsReference,
  formActionsReference,
  formBlocksReference,
  formControlsReference,
  parameterText,
  readBlockCatalog,
  readCatalog,
  readCommandCatalog,
  readControls,
  readFormControls,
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
    readFileSync('skills/model-driven-toolkit/references/form-blocks.md', 'utf8'),
    formBlocksReference(readBlockCatalog()),
    OUTDATED,
  );
  assert.equal(
    readFileSync('skills/model-driven-toolkit/references/controls.md', 'utf8'),
    controlsReference(readControls()),
    OUTDATED,
  );
  assert.equal(
    readFileSync('skills/model-driven-toolkit/references/form-controls.md', 'utf8'),
    formControlsReference(readFormControls()),
    OUTDATED,
  );
});

test('the skill has the same templates as the repository', () => {
  assert.equal(
    readFileSync('skills/model-driven-toolkit/references/approval-formulas.txt', 'utf8'),
    readFileSync('page-templates/approval/1-formulas.txt', 'utf8'),
    OUTDATED,
  );
  assert.equal(
    readFileSync('skills/model-driven-toolkit/references/approval-screen.yaml', 'utf8'),
    readFileSync('page-templates/approval/2-screen.yaml', 'utf8'),
    OUTDATED,
  );
  assert.equal(
    readFileSync(
      'skills/model-driven-toolkit/references/approval-with-answer-formulas.txt',
      'utf8',
    ),
    readFileSync('page-templates/approval-with-answer/1-formulas.txt', 'utf8'),
    OUTDATED,
  );
  assert.equal(
    readFileSync('skills/model-driven-toolkit/references/approval-with-answer-screen.yaml', 'utf8'),
    readFileSync('page-templates/approval-with-answer/2-screen.yaml', 'utf8'),
    OUTDATED,
  );
  assert.equal(
    readFileSync(
      'skills/model-driven-toolkit/references/approval-with-answer-open-button.yaml',
      'utf8',
    ),
    readFileSync('page-templates/approval-with-answer/3-open-button.yaml', 'utf8'),
    OUTDATED,
  );
  assert.equal(
    readFileSync('skills/model-driven-toolkit/references/steps-formulas.txt', 'utf8'),
    readFileSync('page-templates/steps/1-formulas.txt', 'utf8'),
    OUTDATED,
  );
  assert.equal(
    readFileSync('skills/model-driven-toolkit/references/steps-screen.yaml', 'utf8'),
    readFileSync('page-templates/steps/2-screen.yaml', 'utf8'),
    OUTDATED,
  );
});

test('the names that the skill explains exist in the template', () => {
  const skill = readFileSync('skills/model-driven-toolkit/SKILL.md', 'utf8');
  const words = (text) => new Set(text.match(/\w+/g));
  const formulas = words(readFileSync('page-templates/approval/1-formulas.txt', 'utf8'));
  const screen = words(readFileSync('page-templates/approval/2-screen.yaml', 'utf8'));
  const inFormulas = [
    'CurrentRecord',
    'RecordId',
    'Subtitle',
    'RecordDetails',
    'Label',
    'Value',
    'ReasonIsRequired',
    'ReasonLabel',
    'SaveDecision',
  ];
  for (const name of [...inFormulas, 'btnApprove']) {
    assert.ok(skill.includes(name), `SKILL.md no longer explains ${name}. Update this test.`);
  }
  const missing = inFormulas.filter((name) => !formulas.has(name));
  assert.deepEqual(missing, [], 'Update the part Page Templates of SKILL.md.');
  assert.ok(screen.has('btnApprove'), 'Update the part Page Templates of SKILL.md.');
  const answer = 'page-templates/approval-with-answer';
  assert.ok(
    readFileSync('page-templates/approval-with-answer/1-formulas.txt', 'utf8').includes(
      'AnswerFor(',
    ),
    `Update SKILL.md after a change in ${answer}.`,
  );
  assert.ok(
    readFileSync('page-templates/approval-with-answer/2-screen.yaml', 'utf8').includes(
      'pcfAnswer:',
    ),
    `Update SKILL.md after a change in ${answer}.`,
  );
  assert.ok(
    readFileSync('page-templates/approval-with-answer/3-open-button.yaml', 'utf8').includes(
      'pcfApproval:',
    ),
    `Update SKILL.md after a change in ${answer}.`,
  );
});

test('the steps, checks and fields of the template Steps belong together', () => {
  const formulas = readFileSync('page-templates/steps/1-formulas.txt', 'utf8');
  const screen = readFileSync('page-templates/steps/2-screen.yaml', 'utf8');
  const found = (text, pattern) => new Set([...text.matchAll(pattern)].map((match) => match[1]));
  const steps = found(formulas, /Step: "(\w+)", Title:/g);
  assert.ok(steps.size > 1);
  assert.deepEqual(found(screen, /CurrentStep = "(\w+)"/g), steps);
  assert.deepEqual(found(formulas, /Step: "(\w+)"/g), steps);
  const messages = found(screen, /ProblemWith\("(\w+)"\)/g);
  for (const field of found(formulas, /Field: "(\w+)"/g)) {
    assert.ok(messages.has(field), `The check on ${field} has no message on the screen.`);
  }
});

test('the names in the guide and the skill exist in the template Steps', () => {
  const formulas = readFileSync('page-templates/steps/1-formulas.txt', 'utf8');
  const screen = readFileSync('page-templates/steps/2-screen.yaml', 'utf8');
  const texts = [
    readFileSync('skills/model-driven-toolkit/SKILL.md', 'utf8'),
    readFileSync('docs/page-template-steps.md', 'utf8'),
  ];
  const inFormulas = ['WizardSteps', 'Checks', 'SummaryDetails', 'OrderLines', 'SaveAll'];
  const onScreen = ['conContent'];
  for (const text of texts) {
    for (const name of [...inFormulas, ...onScreen]) {
      assert.ok(text.includes(name), `A guide no longer explains ${name}. Update this test.`);
    }
  }
  assert.deepEqual(
    inFormulas.filter(
      (name) =>
        !formulas.includes(`
${name}`),
    ),
    [],
  );
  assert.deepEqual(
    onScreen.filter((name) => !screen.includes(`- ${name}:`)),
    [],
  );
});

test('every example fits the parameters of its action', () => {
  for (const action of readCatalog().actions) {
    const all = action.parameters.length;
    const required = action.parameters.filter((parameter) => !parameter.optional).length;
    for (const example of action.examples) {
      assert.ok(example.parameters.length >= required, example.sentence);
      const last = action.parameters.at(-1);
      assert.ok(last.repeat || example.parameters.length <= all, example.sentence);
      if (last.kind === 'choice') {
        for (const value of example.parameters.slice(required - 1)) {
          assert.match(value, /^\d+ \/\/ \S/);
        }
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

test('the Form Blocks solution contains every block of the catalog', () => {
  const solution = readFileSync('form-blocks/solution/src/Other/Solution.xml', 'utf8');
  const names = [...solution.matchAll(/schemaName="([^"]+)"/g)].map((match) => match[1]);
  assert.deepEqual(
    names,
    readBlockCatalog()
      .blocks.map((block) => block.webResource)
      .sort(),
  );
  const resources = [
    readFileSync('form-blocks/solution/src/WebResources/mdt_/messagebar.html.data.xml', 'utf8'),
    readFileSync('form-blocks/solution/src/WebResources/mdt_/emptystate.html.data.xml', 'utf8'),
    readFileSync('form-blocks/solution/src/WebResources/mdt_/stepper.html.data.xml', 'utf8'),
    readFileSync('form-blocks/solution/src/WebResources/mdt_/accordion.html.data.xml', 'utf8'),
    readFileSync('form-blocks/solution/src/WebResources/mdt_/tablist.html.data.xml', 'utf8'),
    readFileSync('form-blocks/solution/src/WebResources/mdt_/progressbar.html.data.xml', 'utf8'),
    readFileSync('form-blocks/solution/src/WebResources/mdt_/keyfigures.html.data.xml', 'utf8'),
    readFileSync('form-blocks/solution/src/WebResources/mdt_/divider.html.data.xml', 'utf8'),
  ].join('');
  for (const { webResource, webResourceId } of readBlockCatalog().blocks) {
    const identity = `<WebResourceId>${webResourceId}</WebResourceId> <Name>${webResource}</Name>`;
    assert.ok(resources.replaceAll(/\s+/g, ' ').includes(identity));
  }
});

test('the badges show the current number of parts in every module', () => {
  const badges = [
    [readFileSync('docs/images/badge-custom-page-controls.svg', 'utf8'), customPageControlsBadge()],
    [readFileSync('docs/images/badge-form-actions.svg', 'utf8'), formActionsBadge()],
    [readFileSync('docs/images/badge-command-actions.svg', 'utf8'), commandActionsBadge()],
    [readFileSync('docs/images/badge-form-blocks.svg', 'utf8'), formBlocksBadge()],
    [readFileSync('docs/images/badge-form-controls.svg', 'utf8'), formControlsBadge()],
    [readFileSync('docs/images/badge-page-templates.svg', 'utf8'), pageTemplatesBadge()],
  ];
  for (const [committed, current] of badges) {
    assert.equal(committed, current, OUTDATED);
  }
  assert.equal(countOf(1, 'function'), '1 function');
  assert.equal(countOf(2, 'function'), '2 functions');
});
