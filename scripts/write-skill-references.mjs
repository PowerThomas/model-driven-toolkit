import { writeFileSync } from 'node:fs';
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
