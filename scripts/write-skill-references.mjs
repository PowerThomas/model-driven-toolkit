import { writeFileSync } from 'node:fs';
import {
  commandActionsBadge,
  customPageControlsBadge,
  formActionsBadge,
} from './module-badges.mjs';
import {
  commandActionsReference,
  controlsReference,
  formActionsReference,
  readCatalog,
  readCommandCatalog,
  readControls,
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
