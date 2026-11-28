import { asClass, asValue, createContainer, InjectionMode } from 'awilix';
import { CacheService } from './core/cache/cache.service.js';
import { createRedisClient } from './core/cache/redis.js';
import { createPrismaClient, type ExtendedPrismaClient } from './core/database/prisma.js';
import { EventBus } from './core/events/event-bus.js';
import { OutboxService } from './core/events/outbox/outbox.service.js';
import { MailService } from './core/mail/mail.service.js';
import { PushService } from './core/push/push.service.js';
import { RealtimePubSub } from './core/realtime/pubsub.js';
import { StorageService } from './core/storage/storage.service.js';
import { AuditRepository, AuditService } from './modules/audit/index.js';
import { AuthController, AuthRepository, AuthService } from './modules/auth/index.js';
import { DevicesRepository, DevicesService } from './modules/devices/index.js';
import { FilesRepository, FilesService } from './modules/files/index.js';
import { PurchasesService } from './modules/purchases/index.js';
import { UsersController, UsersRepository, UsersService } from './modules/users/index.js';

export interface AppCradle {
  prisma: ExtendedPrismaClient;
  redis: ReturnType<typeof createRedisClient>;
  eventBus: EventBus;
  pubsub: RealtimePubSub;
  cacheService: CacheService;
  outboxService: OutboxService;
  mailService: MailService;
  pushService: PushService;
  storageService: StorageService;
  auditRepository: AuditRepository;
  auditService: AuditService;
  usersRepository: UsersRepository;
  usersService: UsersService;
  usersController: UsersController;
  authRepository: AuthRepository;
  authService: AuthService;
  authController: AuthController;
  devicesRepository: DevicesRepository;
  devicesService: DevicesService;
  filesRepository: FilesRepository;
  filesService: FilesService;
  purchasesService: PurchasesService;
}

export async function createAppContainer(existingPrisma?: ExtendedPrismaClient) {
  const prisma = existingPrisma ?? (await createPrismaClient());
  const redis = createRedisClient();
  const eventBus = new EventBus();
  const pubsub = new RealtimePubSub(redis, eventBus);

  const container = createContainer<AppCradle>({
    injectionMode: InjectionMode.CLASSIC,
  });

  container.register({
    prisma: asValue(prisma),
    redis: asValue(redis),
    eventBus: asValue(eventBus),
    pubsub: asValue(pubsub),
    cacheService: asClass(CacheService).singleton(),
    outboxService: asClass(OutboxService).singleton(),
    mailService: asClass(MailService).singleton(),
    pushService: asClass(PushService).singleton(),
    storageService: asClass(StorageService).singleton(),
    auditRepository: asClass(AuditRepository).singleton(),
    auditService: asClass(AuditService).singleton(),
    usersRepository: asClass(UsersRepository).singleton(),
    usersService: asClass(UsersService).singleton(),
    usersController: asClass(UsersController).singleton(),
    authRepository: asClass(AuthRepository).singleton(),
    authService: asClass(AuthService).singleton(),
    authController: asClass(AuthController).singleton(),
    devicesRepository: asClass(DevicesRepository).singleton(),
    devicesService: asClass(DevicesService).singleton(),
    filesRepository: asClass(FilesRepository).singleton(),
    filesService: asClass(FilesService).singleton(),
    purchasesService: asClass(PurchasesService).singleton(),
  });

  return container;
}
