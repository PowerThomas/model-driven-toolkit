import { viewTables } from '../core/host/platform-access';
import { isGuid, list, TextInput } from '../core/inputs';
import { invalid } from '../core/operation-error';
import { withoutNote } from '../core/parameters';

/** Power Fx only gives the name of a view as text. A name can differ per language, so it is refused. */
function viewId(value: string, property: string): string {
  const id = value.replace(/^\{|\}$/g, '');
  if (!isGuid(id)) {
    throw invalid(
      `${property}: "${value}" is not the GUID of a view. A view that you choose in Power Fx, such as 'Accounts (Views)'.'Active Accounts', only gives its name. Open the view in the app, copy the GUID after "viewid=" in the address, and add the name as a note: "<GUID> // Active Accounts".`,
    );
  }
  return id.toLowerCase();
}

/** Reads "<GUID> // Active Accounts; <GUID> // My Active Accounts". */
export function viewIds(value: TextInput, property: string): string[] {
  return (value ?? '')
    .split(/[;\r\n]+/)
    .flatMap((item) => list(withoutNote(item)))
    .map((item) => viewId(item, property));
}

/** With a view that is not there, the lookup window keeps loading without any message. */
export async function checkViews(ids: string[], tables: readonly string[]): Promise<void> {
  const known = ids.length > 0 ? await viewTables([...new Set(ids)]) : undefined;
  if (!known) {
    return;
  }
  for (const id of ids) {
    const table = known.get(id);
    if (!table) {
      throw invalid(
        `The view "${id}" does not exist in this environment. Add the view to your solution, or copy the GUID of the view that is here.`,
      );
    }
    if (!tables.includes(table)) {
      throw invalid(`The view "${id}" belongs to the table "${table}", and that is not in Tables.`);
    }
  }
}
