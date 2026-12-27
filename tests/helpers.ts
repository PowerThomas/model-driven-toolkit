export type Raw = Record<string, unknown>;

/** Builds manifest-style parameters: { Name: value } becomes { Name: { raw: value } }. */
export function parameters<TInputs>(defaults: Raw, values: Raw = {}): TInputs {
  const entries = Object.entries({ ...defaults, ...values });
  return Object.fromEntries(entries.map(([name, raw]) => [name, { raw }])) as TInputs;
}

export function setClientApi(api: unknown): void {
  Object.defineProperty(globalThis, 'Xrm', { value: api, configurable: true, writable: true });
}

export function tick(milliseconds = 5): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

interface TestedControl<TContext, TOutputs> {
  init(context: TContext, notify: () => void): void;
  updateView(context: TContext): void;
  getOutputs(): TOutputs;
  destroy(): void;
}

/** A minimal host: reads outputs on notification and records which result each event sees. */
export function mount<TInputs, TOutputs>(
  control: TestedControl<never, TOutputs>,
  defaults: Raw,
  hostContext: Raw = {},
) {
  const log: { event: string; outputs: TOutputs }[] = [];
  let outputs: TOutputs | undefined;
  const record = (event: string) => () => {
    log.push({ event, outputs: outputs as TOutputs });
  };
  const context = (values: Raw) =>
    ({
      ...hostContext,
      parameters: parameters<TInputs>(defaults, values),
      events: {
        OnCompleted: record('OnCompleted'),
        OnFailed: record('OnFailed'),
        OnTimeout: record('OnTimeout'),
      },
    }) as never;
  control.init(context({}), () => {
    queueMicrotask(() => {
      outputs = control.getOutputs();
    });
  });
  control.updateView(context({}));
  return {
    log,
    outputs: () => control.getOutputs(),
    /** What Power Fx sees: undefined until the control notifies the host. */
    reported: () => outputs,
    async update(values: Raw) {
      control.updateView(context(values));
      await tick();
    },
  };
}
