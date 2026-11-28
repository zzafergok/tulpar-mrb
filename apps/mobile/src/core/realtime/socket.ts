import { RealtimeEventSchema, type RealtimeEvent } from '@tulpar/contracts';
import { env } from '@/config/env';
import { tokenStorage } from '@/core/auth/token-storage';

type Listener = (event: RealtimeEvent) => void;

class RealtimeSocketClient {
  private ws: WebSocket | null = null;
  private listeners = new Set<Listener>();
  private reconnectDelayMs = 1000;
  private closedManually = false;

  async connect(): Promise<void> {
    if (this.ws && this.ws.readyState <= WebSocket.OPEN) return;
    const token = await tokenStorage.getAccessToken();
    if (!token) return;

    this.closedManually = false;
    const url = `${env.wsUrl.replace(/\/$/, '')}/ws?token=${encodeURIComponent(token)}`;
    const socket = new WebSocket(url);
    this.ws = socket;

    socket.onopen = () => {
      this.reconnectDelayMs = 1000;
    };

    socket.onmessage = (event) => {
      try {
        const parsed = RealtimeEventSchema.safeParse(JSON.parse(String(event.data)));
        if (parsed.success) {
          for (const listener of this.listeners) {
            listener(parsed.data);
          }
        }
      } catch {
        // ignore non-event control frames
      }
    };

    socket.onclose = () => {
      this.ws = null;
      if (!this.closedManually) {
        const delay = this.reconnectDelayMs;
        this.reconnectDelayMs = Math.min(this.reconnectDelayMs * 2, 16_000);
        setTimeout(() => void this.connect(), delay);
      }
    };
  }

  disconnect(): void {
    this.closedManually = true;
    this.ws?.close();
    this.ws = null;
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }
}

export const realtimeSocket = new RealtimeSocketClient();
