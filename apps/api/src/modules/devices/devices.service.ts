import type { RegisterDeviceBody } from '@tulpar/contracts';
import type { DevicesRepository } from './devices.repository.js';

export class DevicesService {
  constructor(private readonly devicesRepository: DevicesRepository) {}

  async register(userId: string, body: RegisterDeviceBody) {
    const device = await this.devicesRepository.upsertOwned(userId, body);
    return {
      id: device.id,
      pushToken: device.pushToken,
      platform: device.platform as 'ios' | 'android' | 'web',
      appVersion: device.appVersion,
      updatedAt: device.updatedAt.toISOString(),
    };
  }

  async unregister(userId: string, pushToken: string): Promise<void> {
    await this.devicesRepository.deleteOwned(userId, pushToken);
  }
}
