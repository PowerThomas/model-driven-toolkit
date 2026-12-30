import { copyFileSync, writeFileSync } from 'node:fs';
import {
  commandActionsBadge,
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
  readBlockCatalog,
  readCatalog,
  readCommandCatalog,
  readControls,
  readFormControls,
} from './skill-references.mjs';

writeFileSync(
  'skills/model-driven-toolkit/references/form-actions.md',
  formActionsReference(readCatalog()),
);
writeFileSync(
  'skills/model-driven-toolkit/references/command-actions.md',
  commandActionsReference(readCommandCatalog()),
);
writeFileSync(
  'skills/model-driven-toolkit/references/controls.md',
  controlsReference(readControls()),
);
writeFileSync('docs/images/badge-custom-page-controls.svg', customPageControlsBadge());
writeFileSync('docs/images/badge-form-actions.svg', formActionsBadge());
writeFileSync('docs/images/badge-command-actions.svg', commandActionsBadge());
writeFileSync('docs/images/badge-form-blocks.svg', formBlocksBadge());
writeFileSync(
  'skills/model-driven-toolkit/references/form-blocks.md',
  formBlocksReference(readBlockCatalog()),
);
writeFileSync(
  'skills/model-driven-toolkit/references/form-controls.md',
  formControlsReference(readFormControls()),
);
writeFileSync('docs/images/badge-form-controls.svg', formControlsBadge());
writeFileSync('docs/images/badge-page-templates.svg', pageTemplatesBadge());

// The skill has the complete templates, so an assistant without access to GitHub can use them too.
copyFileSync(
  'page-templates/approval/1-formulas.txt',
  'skills/model-driven-toolkit/references/approval-formulas.txt',
);
copyFileSync(
  'page-templates/approval/2-screen.yaml',
  'skills/model-driven-toolkit/references/approval-screen.yaml',
);
copyFileSync(
  'page-templates/approval-with-answer/1-formulas.txt',
  'skills/model-driven-toolkit/references/approval-with-answer-formulas.txt',
);
copyFileSync(
  'page-templates/approval-with-answer/2-screen.yaml',
  'skills/model-driven-toolkit/references/approval-with-answer-screen.yaml',
);
copyFileSync(
  'page-templates/approval-with-answer/3-open-button.yaml',
  'skills/model-driven-toolkit/references/approval-with-answer-open-button.yaml',
);
copyFileSync(
  'page-templates/steps/1-formulas.txt',
  'skills/model-driven-toolkit/references/steps-formulas.txt',
);
copyFileSync(
  'page-templates/steps/2-screen.yaml',
  'skills/model-driven-toolkit/references/steps-screen.yaml',
);
