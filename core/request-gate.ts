/**
 * Turns a maker-controlled request ID into single executions. The first value seen is only a
 * baseline, so a page that opens with an old ID never triggers an operation by itself.
 */
export class RequestGate {
  private last: string | undefined;

  public accept(raw: string | null | undefined): string | undefined {
    const id = (raw ?? '').trim();
    const isNew = this.last !== undefined && id !== this.last;
    this.last = id;
    return isNew && id ? id : undefined;
  }
}
