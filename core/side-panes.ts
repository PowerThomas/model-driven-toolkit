import { Pane, PaneCollection, PaneOptions } from './host/platform';
import { OperationError } from './operation-error';
import { PageInput } from './page-target';

export type Badge = 'unchanged' | 'none' | 'dot' | 'count';

export interface PaneChanges {
  title?: string;
  width?: number;
  badge?: number | boolean;
}

export function badgeValue(badge: Badge, count: number | null): number | boolean | undefined {
  switch (badge) {
    case 'none':
      return false;
    case 'dot':
      return true;
    case 'count':
      return count ?? 0;
    default:
      return undefined;
  }
}

export function getPane(panes: PaneCollection, paneId: string): Pane {
  const pane = panes.getPane(paneId);
  if (!pane) {
    throw new OperationError('PANE_NOT_FOUND', `There is no open pane with ID "${paneId}".`);
  }
  return pane;
}

export function updatePane(pane: Pane, changes: PaneChanges): void {
  if (changes.title !== undefined) {
    pane.title = changes.title;
  }
  if (changes.width !== undefined) {
    pane.width = changes.width;
  }
  if (changes.badge !== undefined) {
    pane.badge = changes.badge;
  }
}

/** Reuses the pane with this ID, or creates it. A new pane is removed if its page cannot load. */
export async function openPane(
  panes: PaneCollection,
  options: PaneOptions,
  page: PageInput,
  badge: PaneChanges['badge'],
): Promise<Pane> {
  const existing = options.paneId ? panes.getPane(options.paneId) : undefined;
  const pane = existing ?? (await panes.createPane(options));
  try {
    await pane.navigate(page);
  } catch (error) {
    if (!existing) {
      pane.close();
    }
    throw error;
  }
  // A new pane already has its title and width.
  updatePane(pane, { ...(existing && { title: options.title, width: options.width }), badge });
  if (existing && options.isSelected !== false) {
    pane.select();
  }
  return pane;
}

const CLOSE_CHECKS = 20;
const CLOSE_CHECK_MS = 50;

/** The app removes a closed pane a moment later. Waiting keeps it out of the reported panes. */
export async function closePane(panes: PaneCollection, pane: Pane): Promise<void> {
  const { paneId } = pane;
  pane.close();
  for (let check = 0; check < CLOSE_CHECKS && panes.getPane(paneId); check += 1) {
    await new Promise((resolve) => setTimeout(resolve, CLOSE_CHECK_MS));
  }
}

export function describePanes(panes: PaneCollection) {
  const ids: string[] = [];
  panes.getAllPanes().forEach((pane) => ids.push(pane.paneId));
  return {
    OpenPaneIds: ids.join(';'),
    SelectedPaneId: panes.getSelectedPane()?.paneId ?? '',
    IsExpanded: panes.state === 1,
  };
}
