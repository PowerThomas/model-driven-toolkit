import { FormContext, FormProcess, FormStage } from '../core/form/form';
import { SettingError } from '../core/parameters';

/** In the place of a column. The space keeps it apart from every logical name. */
export const STAGE = 'process stage';

const GUID = /^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/;

const clean = (id: string) => id.toLowerCase().replace(/[{}]/g, '');

const stagesOf = (process: FormProcess): FormStage[] =>
  process.getActiveProcess()?.getStages().get() ?? [];

const listOfStages = (stages: readonly FormStage[]) =>
  stages.map((stage) => `"${clean(stage.getId())} // ${stage.getName()}"`).join(', ');

/** A record without a process does not know the stages. */
const howToFind = (stages: readonly FormStage[]) =>
  stages.length > 0
    ? `Use ${listOfStages(stages)}.`
    : 'Open a record where the process has started, to see the IDs here.';

/** The name of a stage differs per language, so only the ID counts. The message helps to find it. */
function stageId(process: FormProcess, value: string): string {
  const id = clean(value);
  if (!GUID.test(id)) {
    const stages = stagesOf(process);
    const found = stages.filter((stage) => stage.getName().toLowerCase() === id);
    throw new SettingError(
      `"${value}" must be the ID of a stage. The name is a note and goes after //. ${howToFind(found.length > 0 ? found : stages)}`,
    );
  }
  return id;
}

/** With more processes, the stage can belong to another one. Then there is nothing wrong. */
function checkStages(
  process: FormProcess,
  wanted: ReadonlySet<string>,
  report: (error: SettingError) => void,
): void {
  const stages = stagesOf(process);
  if (stages.length === 0 || stages.some((stage) => wanted.has(clean(stage.getId())))) {
    return;
  }
  process.getEnabledProcesses((processes) => {
    if (Object.keys(processes).length < 2) {
      report(
        new SettingError(
          `the process has no stage with this ID. The stages are ${listOfStages(stages)}.`,
        ),
      );
    }
  });
}

/** A condition on the active stage of the business process flow. Without a process it is not met. */
export function stageCondition(
  form: FormContext,
  values: readonly string[],
  report: (error: SettingError) => void,
): { column: { addOnChange(handler: () => void): void }; isMet: () => boolean } {
  const { process } = form.data;
  if (!process) {
    throw new SettingError('this form has no business process flow.');
  }
  if (values.length === 0) {
    throw new SettingError(`add the ID of at least one stage. ${howToFind(stagesOf(process))}`);
  }
  const wanted = new Set(values.map((value) => stageId(process, value)));
  checkStages(process, wanted, report);
  return {
    column: {
      addOnChange: (handler) => {
        process.addOnStageChange(handler);
        process.addOnProcessStatusChange(handler);
      },
    },
    isMet: () => wanted.has(clean(process.getActiveStage()?.getId() ?? '')),
  };
}
