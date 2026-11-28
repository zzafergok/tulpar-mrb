import type { RealtimeEvent } from '@tulpar/contracts';

type Listener = (event: RealtimeEvent) => void;

export class EventBus {
  private readonly listeners = new Set<Listener>();

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  emit(event: RealtimeEvent): void {
    for (const listener of this.listeners) {
      listener(event);
    }
  }
}
