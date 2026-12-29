import { writeFileSync } from 'node:fs';
import {
  commandActionsBadge,
  customPageControlsBadge,
  formActionsBadge,
  formBlocksBadge,
  formControlsBadge,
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
