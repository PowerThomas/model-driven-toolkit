import { NotificationArea } from './host/platform';
import { tabStorage } from './tab-storage';

export interface AppMessage {
  level: 'success' | 'error' | 'warning' | 'information';
  message: string;
  canClose: boolean;
  /** Undefined means that the message stays. */
  seconds?: number;
  action?: { label: string; run: () => Promise<void> };
}

/** The number of the Client API. */
function levelNumber(level: AppMessage['level']): 1 | 2 | 3 | 4 {
  switch (level) {
    case 'success':
      return 1;
    case 'error':
      return 2;
    case 'warning':
      return 3;
    default:
      return 4;
  }
}

/** A message bar at the top of the app, the only type that exists. */
const MESSAGE_BAR = 2;

/**
 * The ID of the message that the toolkit shows in the app. With more than one message, the app only
 * shows how many there are, so a new one replaces it. The message stays when the page closes, and the
 * app loads a control again for each page. So the ID is in the storage of the browser tab.
 */
const STORAGE_KEY = 'powerthomas.app-notification';

export async function clearMessage(area: NotificationArea): Promise<void> {
  const storage = tabStorage();
  const id = storage?.getItem(STORAGE_KEY);
  if (id) {
    storage?.removeItem(STORAGE_KEY);
    await clearById(area, id);
  }
}

export async function showMessage(area: NotificationArea, message: AppMessage): Promise<void> {
  const { level, canClose, seconds, action } = message;
  await clearMessage(area);
  const id = await area.add({
    type: MESSAGE_BAR,
    level: levelNumber(level),
    message: message.message,
    showCloseButton: canClose,
    ...(action && {
      action: {
        actionLabel: action.label,
        eventHandler: () => {
          void clearById(area, id).then(action.run);
        },
      },
    }),
  });
  tabStorage()?.setItem(STORAGE_KEY, id);
  if (seconds) {
    setTimeout(() => {
      void clearById(area, id);
    }, seconds * 1000);
  }
}

/** The user can have closed it, or a newer message replaced it. Then there is nothing to do. */
async function clearById(area: NotificationArea, id: string): Promise<void> {
  await area.clear(id).then(undefined, () => undefined);
}
