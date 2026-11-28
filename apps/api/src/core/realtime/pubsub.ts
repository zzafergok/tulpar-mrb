import type { RealtimeEvent } from '@tulpar/contracts';
import type { Redis } from 'ioredis';
import type { EventBus } from '../events/event-bus.js';

export class RealtimePubSub {
  private readonly channel = 'tulpar:realtime';
  private subscriber: Redis | null = null;

  constructor(
    private readonly redis: Redis,
    private readonly localBus: EventBus,
  ) {}

  async start(): Promise<void> {
    if (this.subscriber) return;
    this.subscriber = this.redis.duplicate();
    await this.subscriber.connect();
    await this.subscriber.subscribe(this.channel);
    this.subscriber.on('message', (_ch: string, raw: string) => {
      try {
        const parsed = JSON.parse(raw) as RealtimeEvent;
        this.localBus.emit(parsed);
      } catch {
        // ignore malformed event frames
      }
    });
  }

  async publish(event: RealtimeEvent): Promise<void> {
    this.localBus.emit(event);
    try {
      if (this.redis.status === 'ready') {
        await this.redis.publish(this.channel, JSON.stringify(event));
      }
    } catch {
      // in-process bus already notified local subscribers
    }
  }

  async stop(): Promise<void> {
    if (this.subscriber) {
      await this.subscriber.quit();
      this.subscriber = null;
    }
  }
}
