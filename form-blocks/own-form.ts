import { HostForm } from '../core/host/host-form';
import { plainId } from '../core/inputs';

/**
 * Whether a form is the one that this block is on. For a form in a side pane, the app gives the
 * form of the page next to it. That can be another record of the same table, or a saved record
 * next to a new one, so the record must match too.
 */
export function isOwnForm(form: HostForm, table: string, id: string): boolean {
  const { entity } = form.data;
  return !table || (entity.getEntityName() === table && plainId(entity.getId()) === plainId(id));
}
