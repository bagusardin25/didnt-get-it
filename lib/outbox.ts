export interface QueuedTap {
  id: string;
  code: string;
  /** ISO time of the tap itself, not of sending it. */
  at: string;
  day: string;
  photo?: string;
}

export type SendResult = { ok: true; momentId: string } | { ok: false; retry: boolean };

type Store = Pick<Storage, "getItem" | "setItem">;

/**
 * Taps live here until the server has them. The list is read from storage every
 * time, so two open tabs can't overwrite each other's taps, and the server
 * ignores a tap it already has.
 */
export class Outbox {
  private flushing: Promise<void> | null = null;
  private readonly key: string;
  private readonly store: Store;
  private readonly send: (tap: QueuedTap) => Promise<SendResult>;
  private readonly takeBack: (momentId: string) => Promise<void>;
  private readonly changed: () => void;

  constructor(options: {
    key: string;
    store: Store;
    send: (tap: QueuedTap) => Promise<SendResult>;
    /** Called when a tap was undone while it was already on its way. */
    takeBack: (momentId: string) => Promise<void>;
    changed: () => void;
  }) {
    this.key = options.key;
    this.store = options.store;
    this.send = options.send;
    this.takeBack = options.takeBack;
    this.changed = options.changed;
  }

  all(): QueuedTap[] {
    try {
      return JSON.parse(this.store.getItem(this.key) ?? "[]") as QueuedTap[];
    } catch {
      return [];
    }
  }

  private save(taps: QueuedTap[]) {
    this.store.setItem(this.key, JSON.stringify(taps));
    this.changed();
  }

  add(tap: QueuedTap) {
    this.save([...this.all(), tap]);
  }

  /** Returns false when the tap has already been sent. */
  setPhoto(id: string, photo: string): boolean {
    const taps = this.all();
    if (!taps.some((t) => t.id === id)) return false;
    this.save(taps.map((t) => (t.id === id ? { ...t, photo } : t)));
    return true;
  }

  remove(ids: string[]) {
    this.save(this.all().filter((t) => !ids.includes(t.id)));
  }

  flush(): Promise<void> {
    this.flushing ??= this.run().finally(() => {
      this.flushing = null;
    });
    return this.flushing;
  }

  private async run() {
    for (let next = this.all()[0]; next; next = this.all()[0]) {
      const sent = next;
      const result = await this.send(sent);
      if (!result.ok && result.retry) return;
      const current = this.all().find((t) => t.id === sent.id);
      if (!current) {
        if (result.ok) await this.takeBack(result.momentId);
        continue;
      }
      // A photo added while the tap was travelling still has to go out.
      if (result.ok && current.photo !== sent.photo) continue;
      this.remove([sent.id]);
    }
  }
}
