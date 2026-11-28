import { Expo, type ExpoPushMessage, type ExpoPushTicket } from 'expo-server-sdk';
import { config } from '../../config/index.js';
import { logger } from '../logger/logger.js';

export class PushService {
  private readonly expo = new Expo(
    config.expoAccessToken ? { accessToken: config.expoAccessToken } : undefined,
  );

  async send(params: {
    tokens: string[];
    title: string;
    body: string;
    data?: Record<string, unknown>;
  }): Promise<{ ticketIds: string[]; invalidTokens: string[] }> {
    const validMessages: ExpoPushMessage[] = [];
    const invalidTokens: string[] = [];

    for (const token of params.tokens) {
      if (!Expo.isExpoPushToken(token)) {
        invalidTokens.push(token);
        continue;
      }
      validMessages.push({
        to: token,
        sound: 'default',
        title: params.title,
        body: params.body,
        data: params.data,
      });
    }

    const ticketIds: string[] = [];
    const chunks = this.expo.chunkPushNotifications(validMessages);

    for (const chunk of chunks) {
      const tickets: ExpoPushTicket[] = await this.expo.sendPushNotificationsAsync(chunk);
      tickets.forEach((ticket, idx) => {
        if (ticket.status === 'ok') {
          ticketIds.push(ticket.id);
        } else {
          logger.warn({ ticket }, 'Expo push ticket error');
          const target = chunk[idx]?.to;
          if (ticket.details?.error === 'DeviceNotRegistered' && typeof target === 'string') {
            invalidTokens.push(target);
          }
        }
      });
    }

    return { ticketIds, invalidTokens };
  }

  async checkReceipts(ticketIds: string[]): Promise<string[]> {
    if (ticketIds.length === 0) return [];
    const expiredTickets: string[] = [];
    const chunks = this.expo.chunkPushNotificationReceiptIds(ticketIds);

    for (const chunk of chunks) {
      const receipts = await this.expo.getPushNotificationReceiptsAsync(chunk);
      for (const [id, receipt] of Object.entries(receipts)) {
        if (receipt.status === 'error' && receipt.details?.error === 'DeviceNotRegistered') {
          expiredTickets.push(id);
        }
      }
    }

    return expiredTickets;
  }
}
