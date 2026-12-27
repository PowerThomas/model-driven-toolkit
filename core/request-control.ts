import { HostContext, resolvePlatform } from './host/platform-access';
import { Platform } from './host/platform';
import { OperationError, toOperationError } from './operation-error';
import { RequestGate } from './request-gate';

export interface OperationOutputs {
  IsAvailable: boolean;
  Status: 'Idle' | 'Completed' | 'Failed';
  CompletedRequestId: string;
  ErrorCode: string;
  ErrorMessage: string;
}

export interface RequestContext<TInputs> extends HostContext {
  parameters: TInputs;
  events?: { OnCompleted?: () => void; OnFailed?: () => void };
}

interface RequestInputs {
  RequestId: { raw: string | null };
}

/**
 * Shared lifecycle for controls that run one operation per new RequestId.
 * Every accepted request produces exactly one result and one event.
 */
export abstract class RequestControl<TInputs extends RequestInputs, TData extends object> {
  private readonly gate = new RequestGate();
  private context: RequestContext<TInputs>;
  private notify: () => void;
  private pendingEvents: ('OnCompleted' | 'OnFailed')[] = [];
  private isRunning = false;
  private isDestroyed = false;
  private hasReported = false;
  private data: TData;
  private outputs: OperationOutputs = {
    IsAvailable: false,
    Status: 'Idle',
    CompletedRequestId: '',
    ErrorCode: '',
    ErrorMessage: '',
  };

  protected abstract emptyData(): TData;
  protected abstract isAvailable(platform: Platform): boolean;
  /** Must read all inputs before its first await, so later changes cannot affect the request. */
  protected abstract execute(inputs: TInputs, platform: Platform): Promise<TData>;

  public init(context: RequestContext<TInputs>, notifyOutputChanged: () => void): void {
    this.context = context;
    this.notify = notifyOutputChanged;
    this.data = this.emptyData();
  }

  public updateView(context: RequestContext<TInputs>): void {
    this.context = context;
    const platform = resolvePlatform(context);
    const isAvailable = this.isAvailable(platform);
    // The host shows blank outputs until the first notification, so always report once.
    if (!this.hasReported || isAvailable !== this.outputs.IsAvailable) {
      this.hasReported = true;
      this.outputs = { ...this.outputs, IsAvailable: isAvailable };
      this.notify();
    }
    const requestId = this.gate.accept(context.parameters.RequestId.raw);
    if (requestId) {
      void this.run(requestId, platform);
    }
  }

  public getOutputs(): OperationOutputs & TData {
    // Raise events after the host has read the outputs, so Power Fx handlers see this result.
    const events = this.pendingEvents;
    this.pendingEvents = [];
    if (events.length > 0) {
      setTimeout(() => {
        this.raise(events);
      }, 0);
    }
    return { ...this.outputs, ...this.data };
  }

  public destroy(): void {
    this.isDestroyed = true;
  }

  private async run(requestId: string, platform: Platform): Promise<void> {
    if (this.isRunning) {
      this.fail(requestId, new OperationError('BUSY', 'The previous request is still running.'));
      return;
    }
    this.isRunning = true;
    try {
      const data = await this.execute(this.context.parameters, platform);
      this.finish(requestId, data);
    } catch (error) {
      this.fail(requestId, toOperationError(error));
    } finally {
      this.isRunning = false;
    }
  }

  private finish(requestId: string, data: TData): void {
    this.publish('OnCompleted', data, {
      Status: 'Completed',
      CompletedRequestId: requestId,
      ErrorCode: '',
      ErrorMessage: '',
    });
  }

  private fail(requestId: string, error: OperationError): void {
    this.publish('OnFailed', this.emptyData(), {
      Status: 'Failed',
      CompletedRequestId: requestId,
      ErrorCode: error.code,
      ErrorMessage: error.message,
    });
  }

  private publish(
    event: 'OnCompleted' | 'OnFailed',
    data: TData,
    result: Omit<OperationOutputs, 'IsAvailable'>,
  ): void {
    if (this.isDestroyed) {
      return;
    }
    this.data = data;
    this.outputs = { ...this.outputs, ...result };
    this.pendingEvents.push(event);
    this.notify();
  }

  private raise(events: ('OnCompleted' | 'OnFailed')[]): void {
    if (this.isDestroyed) {
      return;
    }
    for (const event of events) {
      if (event === 'OnCompleted') {
        this.context.events?.OnCompleted?.();
      } else {
        this.context.events?.OnFailed?.();
      }
    }
  }
}
