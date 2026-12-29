/** Resolves when what it shows is up to date. */
export type Listener = () => unknown;

/** Nobody should wait longer than this for a page to catch up after something was saved. */
const PATIENCE_MS = 4000;

export class Listeners {
  private readonly all = new Set<Listener>();

  get size() {
    return this.all.size;
  }

  add(listener: Listener) {
    this.all.add(listener);
  }

  delete(listener: Listener) {
    this.all.delete(listener);
  }

  /** Tells everyone, and resolves once they show it. Waiting for that keeps a form from closing onto the old state. */
  async tell(patience = PATIENCE_MS): Promise<void> {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const enough = new Promise((resolve) => (timer = setTimeout(resolve, patience)));
    await Promise.race([Promise.allSettled([...this.all].map(async (l) => l())), enough]);
    clearTimeout(timer);
  }
}
