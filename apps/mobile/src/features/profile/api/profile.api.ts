import type { UpdateMeBody, UserDto } from '@tulpar/contracts';
import { apiClient } from '@/core/api/api';

export const profileApi = {
  async getMe(): Promise<UserDto> {
    const res = await apiClient.users.me();
    return res.data;
  },

  async updateMe(body: UpdateMeBody): Promise<UserDto> {
    const res = await apiClient.users.updateMe({ body });
    return res.data;
  },
};
