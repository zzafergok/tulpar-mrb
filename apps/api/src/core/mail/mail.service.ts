import nodemailer from 'nodemailer';
import { config } from '../../config/index.js';
import { logger } from '../logger/logger.js';

export class MailService {
  private readonly transporter = nodemailer.createTransport({
    host: config.mail.host,
    port: config.mail.port,
    secure: false,
  });

  async sendMail(params: { to: string; subject: string; text: string }): Promise<void> {
    try {
      await this.transporter.sendMail({
        from: config.mail.from,
        to: params.to,
        subject: params.subject,
        text: params.text,
      });
    } catch (error) {
      logger.warn({ err: error, to: params.to }, 'Mail delivery skipped');
    }
  }
}
