/**
 * Connects a custom page in a dialog to the Page Dialog that opened it.
 *
 * Both pages run in their own frame with the same origin. The Page Dialog leaves a random link id
 * in the session storage of this browser tab, and listens on a channel that only that id opens.
 * Other tabs and other dialogs do not know the id. The answer itself is never stored.
 */
const STORAGE_KEY = 'powerthomas.dialog-link';
const CHANNEL_PREFIX = 'powerthomas.dialog-result.';

export interface DialogLink {
  answer(): string;
  close(): void;
}

/** Undefined when the browser blocks storage; dialogs must keep working without an answer. */
function tabStorage(): Storage | undefined {
  try {
    return globalThis.sessionStorage;
  } catch {
    return undefined;
  }
}

/** Every message is an answer from the dialog or the confirmation of the opening page. */
type LinkMessage = { answer: string } | 'received';

/** For the page that opens the dialog. The previous link returns when a nested dialog closes. */
export function openDialogLink(): DialogLink {
  const storage = tabStorage();
  if (!storage) {
    return { answer: () => '', close: () => undefined };
  }
  const id = crypto.randomUUID();
  const previousId = storage.getItem(STORAGE_KEY);
  const channel = new BroadcastChannel(CHANNEL_PREFIX + id);
  let latest = '';
  channel.onmessage = ({ data }: MessageEvent<LinkMessage>) => {
    if (data !== 'received') {
      latest = data.answer;
      channel.postMessage('received' satisfies LinkMessage);
    }
  };
  const close = () => {
    globalThis.removeEventListener('pagehide', close);
    channel.close();
    if (previousId === null) {
      storage.removeItem(STORAGE_KEY);
    } else {
      storage.setItem(STORAGE_KEY, previousId);
    }
  };
  storage.setItem(STORAGE_KEY, id);
  // A refresh of the browser ends the dialog without a result, and storage survives it.
  globalThis.addEventListener('pagehide', close);
  return { answer: () => latest, close };
}

/** For the page in the dialog. Read it at the start: a nested dialog replaces it for a while. */
export function currentLinkId(): string | undefined {
  return tabStorage()?.getItem(STORAGE_KEY) ?? undefined;
}

/** Resolves to true once the opening page has confirmed the answer, so the dialog can close. */
export function sendAnswer(linkId: string, answer: string, waitMs = 2000): Promise<boolean> {
  return new Promise((resolve) => {
    const channel = new BroadcastChannel(CHANNEL_PREFIX + linkId);
    const finish = (isReceived: boolean) => {
      clearTimeout(timer);
      channel.close();
      resolve(isReceived);
    };
    const timer = setTimeout(() => {
      finish(false);
    }, waitMs);
    channel.onmessage = ({ data }: MessageEvent<LinkMessage>) => {
      if (data === 'received') {
        finish(true);
      }
    };
    channel.postMessage({ answer } satisfies LinkMessage);
  });
}
