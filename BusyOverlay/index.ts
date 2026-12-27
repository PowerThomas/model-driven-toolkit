import { HostContext, resolvePlatform } from '../core/host/platform-access';
import { text } from '../core/inputs';
import { IInputs, IOutputs } from './generated/ManifestTypes';

const DEFAULT_MESSAGE = 'Loading...';
const DEFAULT_MAX_SECONDS = 60;

interface OverlayContext extends HostContext {
  parameters: IInputs;
  events?: { OnTimeout?: () => void };
}

/** Shows the app's own progress indicator while IsBusy is true. */
export class BusyOverlay {
  private context: OverlayContext;
  private notify: () => void;
  private shownMessage: string | undefined;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private hasReported = false;
  private hasPendingEvent = false;
  private isDestroyed = false;
  private outputs = { IsAvailable: false, HasTimedOut: false };

  public init(context: OverlayContext, notifyOutputChanged: () => void): void {
    this.context = context;
    this.notify = notifyOutputChanged;
  }

  public updateView(context: OverlayContext): void {
    this.context = context;
    const isAvailable = resolvePlatform(context).showProgress !== undefined;
    if (!context.parameters.IsBusy.raw) {
      this.hide();
      this.publish(isAvailable, false);
      return;
    }
    this.publish(isAvailable, this.outputs.HasTimedOut);
    // After a timeout the overlay stays away until IsBusy has been false again.
    if (isAvailable && !this.outputs.HasTimedOut) {
      this.show(text(context.parameters.Message.raw) ?? DEFAULT_MESSAGE);
    }
  }

  public getOutputs(): IOutputs {
    // Raise the event after the host has read the outputs, so OnTimeout sees HasTimedOut.
    if (this.hasPendingEvent) {
      this.hasPendingEvent = false;
      setTimeout(() => {
        if (!this.isDestroyed) {
          this.context.events?.OnTimeout?.();
        }
      }, 0);
    }
    return this.outputs;
  }

  public destroy(): void {
    this.isDestroyed = true;
    this.hide();
  }

  private show(message: string): void {
    if (message === this.shownMessage) {
      return;
    }
    resolvePlatform(this.context).showProgress?.(message);
    this.shownMessage = message;
    if (this.timer === undefined) {
      const seconds = this.context.parameters.MaxSeconds.raw ?? 0;
      this.timer = setTimeout(
        () => {
          this.expire();
        },
        (seconds > 0 ? seconds : DEFAULT_MAX_SECONDS) * 1000,
      );
    }
  }

  private hide(): void {
    clearTimeout(this.timer);
    this.timer = undefined;
    if (this.shownMessage !== undefined) {
      this.shownMessage = undefined;
      resolvePlatform(this.context).closeProgress?.();
    }
  }

  /** The overlay blocks the whole app, so a formula that never resets IsBusy must not trap users. */
  private expire(): void {
    this.hide();
    this.hasPendingEvent = true;
    this.publish(this.outputs.IsAvailable, true);
  }

  private publish(IsAvailable: boolean, HasTimedOut: boolean): void {
    const { outputs } = this;
    const hasChanged = outputs.IsAvailable !== IsAvailable || outputs.HasTimedOut !== HasTimedOut;
    // The host shows blank outputs until the first notification, so always report once.
    if (!this.hasReported || hasChanged) {
      this.hasReported = true;
      this.outputs = { IsAvailable, HasTimedOut };
      this.notify();
    }
  }
}
