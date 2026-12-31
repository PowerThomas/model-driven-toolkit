import { NotificationArea } from './host/platform';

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
 * The message of the toolkit in the app. With more than one, the app only shows how many there
 * are, so a new message replaces it. It lives here and not in the control, because the message
 * stays when the page with the control closes.
 */
let current: { id: string; timer?: ReturnType<typeof setTimeout> } | undefined;

export async function clearMessage(area: NotificationArea): Promise<void> {
  const shown = current;
  if (shown) {
    current = undefined;
    clearTimeout(shown.timer);
    // A user can have closed it, so a failure here is not a problem.
    await area.clear(shown.id).then(undefined, () => undefined);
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
          void clearOwn(area, id).then(action.run);
        },
      },
    }),
  });
  current = { id };
  if (seconds) {
    current.timer = setTimeout(() => {
      void clearOwn(area, id);
    }, seconds * 1000);
  }
}

/** Clears this message, unless a newer one replaced it. */
async function clearOwn(area: NotificationArea, id: string): Promise<void> {
  if (current?.id === id) {
    await clearMessage(area);
  }
}
