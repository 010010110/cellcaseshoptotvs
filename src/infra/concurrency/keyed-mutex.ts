import { lockContentionCounter } from '../../observability/metrics';

export class KeyedMutex {
  private readonly queue = new Map<string, Promise<void>>();

  async withLock<T>(key: string, task: () => Promise<T>): Promise<T> {
    const pending = this.queue.get(key);
    if (pending) {
      lockContentionCounter.inc();
      await pending;
    }

    let release: () => void = () => undefined;
    const current = new Promise<void>((resolve) => {
      release = resolve;
    });

    this.queue.set(key, current);

    try {
      return await task();
    } finally {
      release();
      if (this.queue.get(key) === current) {
        this.queue.delete(key);
      }
    }
  }
}
