import type { UpdateMeBody, UserDto } from '@tulpar/contracts';
import { withTransaction, type ExtendedPrismaClient } from '../../core/database/prisma-exports.js';
import { NotFoundError } from '../../core/errors/http-errors.js';
import type { RealtimePubSub } from '../../core/realtime/pubsub.js';
import { toUserDto } from './users.mapper.js';
import type { UsersRepository } from './users.repository.js';

export class UsersService {
  constructor(
    private readonly usersRepository: UsersRepository,
    private readonly prisma: ExtendedPrismaClient,
    private readonly pubsub: RealtimePubSub,
  ) {}

  async getMe(userId: string): Promise<UserDto> {
    const user = await this.usersRepository.findByIdOwned(userId);
    if (!user) throw new NotFoundError('User');
    return toUserDto(user);
  }

  async updateMe(userId: string, input: UpdateMeBody): Promise<UserDto> {
    const updated = await this.usersRepository.updateOwned(userId, input);
    if (!updated) throw new NotFoundError('User');
    const dto = toUserDto(updated);

    await this.pubsub.publish({
      type: 'profile.updated',
      entity: 'profile',
      userId,
      payload: {
        displayName: dto.displayName,
        locale: dto.locale,
        photoUrl: dto.photoUrl,
      },
    });

    return dto;
  }

  async deleteMe(userId: string): Promise<void> {
    const deleted = await withTransaction(this.prisma, async () =>
      this.usersRepository.softDeleteOwned(userId),
    );
    if (!deleted) throw new NotFoundError('User');
  }
}
