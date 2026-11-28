import type { FastifyInstance } from 'fastify';
import { verifyAccessToken } from '../auth/jwt.js';
import type { EventBus } from '../events/event-bus.js';

export async function registerWebSocketServer(
  app: FastifyInstance,
  eventBus: EventBus,
): Promise<void> {
  app.get('/ws', { websocket: true }, async (socket, req) => {
    const queryToken =
      typeof (req.query as Record<string, unknown>)?.token === 'string'
        ? ((req.query as Record<string, unknown>).token as string)
        : undefined;
    const headerAuth = req.headers.authorization?.replace(/^Bearer\s+/i, '');
    const token = queryToken ?? headerAuth;

    let userId: string | null = null;

    if (token) {
      try {
        const claims = await verifyAccessToken(token);
        userId = claims.sub;
      } catch {
        socket.close(4001, 'Unauthorized');
        return;
      }
    } else {
      socket.close(4001, 'Missing token');
      return;
    }

    const unsubscribe = eventBus.subscribe((event) => {
      if (userId && event.userId === userId && socket.readyState === socket.OPEN) {
        socket.send(JSON.stringify(event));
      }
    });

    socket.on('message', async (raw: Buffer) => {
      try {
        const msg = JSON.parse(raw.toString('utf8')) as { type?: string; token?: string };
        if (msg.type === 'reauth' && typeof msg.token === 'string') {
          const claims = await verifyAccessToken(msg.token);
          userId = claims.sub;
          socket.send(JSON.stringify({ type: 'reauth.ok' }));
        }
      } catch {
        socket.close(4001, 'Reauth failed');
      }
    });

    socket.on('close', () => {
      unsubscribe();
    });
  });
}
