# TULPAR-MRB (Mobile + React Native + Backend)

**TULPAR-MRB**; `tulpar-mrf` mobil mimarisini koruyarak tüm Firebase servislerinin yerine kendi kontrolünüzdeki **Fastify 5, Prisma 7 (çoklu veritabanı), Redis / BullMQ, WebSocket, S3 / MinIO, Mailpit, Sentry ve PostHog** altyapısını kullanan; uçtan uca Zod sözleşmeli (`@tulpar/contracts`), strict TypeScript ve pnpm + Turborepo tabanlı production monorepo şablonudur.

---

## İçindekiler

- [TULPAR-MRB (Mobile + React Native + Backend)](#tulpar-mrb-mobile--react-native--backend)
  - [İçindekiler](#i̇çindekiler)
  - [Firebase → Custom Backend Karşılıkları](#firebase--custom-backend-karşılıkları)
  - [Teknoloji Yığını](#teknoloji-yığını)
  - [Klasör Yapısı ve `test/` Standardı](#klasör-yapısı-ve-test-standardı)
  - [Expo ile Kullanım: Expo Go Değil, Development Build!](#expo-ile-kullanım-expo-go-değil-development-build)
  - [Önkoşullar ve Hızlı Başlangıç](#önkoşullar-ve-hızlı-başlangıç)
    - [Önkoşullar](#önkoşullar)
    - [Adım 1: Kurulum ve Ortam Değişkenleri](#adım-1-kurulum-ve-ortam-değişkenleri)
    - [Adım 2: Veritabanı ve Altyapı Servislerini Başlatma](#adım-2-veritabanı-ve-altyapı-servislerini-başlatma)
    - [Adım 3: Uygulamaları Çalıştırma](#adım-3-uygulamaları-çalıştırma)
  - [Kilit Konularda Nasıl İlerlenmeli? (Geliştirici Rehberi)](#kilit-konularda-nasıl-i̇lerlenmeli-geliştirici-rehberi)
    - [1. Yeni Bir Özelliği Uçtan Uca Ekleme (Contract → API → Mobile)](#1-yeni-bir-özelliği-uçtan-uca-ekleme-contract--api--mobile)
    - [2. Veritabanı Sağlayıcısı Değiştirme ve Taşınabilirlik (`Prisma 7`)](#2-veritabanı-sağlayıcısı-değiştirme-ve-taşınabilirlik-prisma-7)
    - [3. Auth, Refresh Token Rotasyonu ve Sosyal Giriş](#3-auth-refresh-token-rotasyonu-ve-sosyal-giriş)
    - [4. Gerçek Zamanlı Senkronizasyon (WebSocket + Redis Pub/Sub)](#4-gerçek-zamanlı-senkronizasyon-websocket--redis-pubsub)
    - [5. Dosya Yükleme ve Arka Plan İşleri (S3 / MinIO + BullMQ)](#5-dosya-yükleme-ve-arka-plan-i̇şleri-s3--minio--bullmq)
    - [6. Abonelik (RevenueCat), Push ve Force Update](#6-abonelik-revenuecat-push-ve-force-update)
  - [Test, Kalite ve Komut Referansı](#test-kalite-ve-komut-referansı)
  - [Yayınlama \& App Store / Google Play Kontrol Listesi](#yayınlama--app-store--google-play-kontrol-listesi)
  - [📄 Lisans](#-lisans)

---

## Firebase → Custom Backend Karşılıkları

| Firebase (`tulpar-mrf`) | Custom Backend (`tulpar-mrb`)                                                                                                               |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Firebase Auth           | Kendi JWT Auth sistemimiz: kısa ömürlü Access Token + Rotating Refresh Token (family reuse detection) + backend Google/Apple JWKS doğrulama |
| Firestore               | Fastify 5 REST API + Prisma 7 + TanStack Query (MMKV persist)                                                                               |
| Firestore `onSnapshot`  | JWT doğrulamalı WebSocket (`/ws`) + Redis Pub/Sub + `useRealtimeInvalidate`                                                                 |
| Cloud Functions v2      | `apps/api` modülleri (`routes -> controller -> service -> repository`) + BullMQ `worker`                                                    |
| Security Rules          | Route Guard (`requireAuth`, `requireRole`) + Repository sahiplik filtreleri                                                                 |
| Firebase Storage        | S3 / Cloudflare R2 / MinIO presigned PUT/GET URL + confirm + worker yetim dosya temizliği                                                   |
| FCM Messaging           | `expo-notifications` push token (`/api/v1/devices`) + `expo-server-sdk` + receipt kontrolü                                                  |
| Crashlytics             | Sentry (`@sentry/node` + `@sentry/react-native`), `x-request-id` korelasyonu                                                                |
| Firebase Analytics      | Rıza kontrollü PostHog (`posthog-react-native`, ATT + KVKK rızası öncesi kapalı)                                                            |
| Remote Config           | `GET /api/v1/app-config` (`minSupportedVersion` + `featureFlags`)                                                                           |
| Firebase Emulator Suite | Docker Compose (PostgreSQL/MySQL/MSSQL/MongoDB + Redis + MinIO + Mailpit)                                                                   |

---

## Teknoloji Yığını

- **Monorepo & Kalite:** `pnpm` workspaces (`>= 9`), Turborepo, Node.js `>= 22`, TypeScript strict, ESLint 9 flat config + mimari sınır kuralları, Prettier, Husky + lint-staged + commitlint
- **Paylaşılan Paketler:**
  - `@tulpar/contracts`: Zod şemaları, endpoint tanımları, hata kodları ve WebSocket event sözleşmeleri
  - `@tulpar/api-client`: Contract tabanlı tipli fetch istemcisi (otomatik 401 single-flight token yenileme)
  - `@tulpar/eslint-config` & `@tulpar/tsconfig`: Workspace geneli ortak lint ve TS ayarları
- **Backend (`apps/api`):**
  - Fastify 5, `fastify-type-provider-zod`, Awilix DI konteyneri, Pino yapılandırılmış loglama
  - Prisma 7 (`prisma.config.ts` + driver adapter'lar: PostgreSQL, MySQL/MariaDB, SQLite, SQL Server ve ayrı MongoDB profili)
  - Redis (`ioredis`) + BullMQ worker (`src/worker.ts`), `@fastify/websocket`, `@aws-sdk/client-s3`, Nodemailer, Expo Server SDK
  - `@fastify/helmet`, `@fastify/cors`, `@fastify/rate-limit`, OpenAPI 3 / Scalar (`/docs`), Sentry + OpenTelemetry + Prometheus (`/metrics`)
- **Mobil (`apps/mobile`):**
  - Expo SDK 58 (New Architecture + Hermes), Expo Router, EAS Build / Update / Submit
  - TanStack Query (+ MMKV persister), Zustand (sadece UI/session), `expo-secure-store` (JWT token'lar), `react-native-mmkv`
  - Unistyles v3 (token tabanlı light/dark tema), `@shopify/flash-list`, `expo-image`, `expo-image-manipulator`, Reanimated + Worklets, Gesture Handler, `@gorhom/bottom-sheet`, `react-hook-form` + Zod
  - `i18next` + `expo-localization` (`tr`/`en`), `@react-native-google-signin/google-signin`, `expo-apple-authentication`, `react-native-purchases`, `expo-notifications`
- **Test:** Vitest (`@tulpar/contracts`, `@tulpar/api-client`, `@tulpar/api` unit & SQLite/Testcontainers int), Jest (`jest-expo`) + React Native Testing Library (`@tulpar/mobile`), Maestro E2E

---

## Klasör Yapısı ve `test/` Standardı

> Tüm test dosyaları çalışma alanlarının `test/` klasörlerinde tutulur; `src/` içinde `__tests__/` veya `*.test.*` bulunmaz.

```text
tulpar-mrb/
├── .github/workflows/                 # ci.yml, api-deploy.yml, eas-build.yml, eas-update.yml
├── .husky/                            # pre-commit (lint-staged), commit-msg (commitlint)
├── .maestro/                          # E2E senaryoları (auth-flow.yaml, onboarding.yaml)
├── docs/
│   ├── adr/                           # Mimari karar kayıtları (0001..0003)
│   ├── data-model.md                  # Modeller, index'ler, soft-delete ve sahiplik kuralları
│   ├── db-portability.md              # Çoklu DB kuralları ve yasaklı Prisma özellikleri
│   └── runbooks/release.md            # API migrate/deploy + EAS Build vs OTA ve rollback rehberi
├── infra/
│   ├── docker/                        # api.Dockerfile, worker.Dockerfile (multi-stage, non-root)
│   └── compose/                       # docker-compose.yml + postgres/mysql/mssql/mongo overlay'leri
├── packages/
│   ├── contracts/                     # Zod şemaları, endpoint & WS kontratları + test/
│   ├── api-client/                    # Tipli HTTP client + 401 refresh interceptor + test/
│   ├── eslint-config/                 # Katman & import sınırlarını zorlayan ESLint preset'i
│   └── tsconfig/                      # Ortak strict TypeScript konfigürasyonları
├── apps/
│   ├── api/
│   │   ├── prisma.config.ts           # DB_PROVIDER -> şema ve migration klasörü seçimi
│   │   ├── prisma/
│   │   │   ├── models/                # TEK KAYNAK: provider-bağımsız .prisma model dosyaları
│   │   │   ├── providers/             # postgresql, mysql, sqlite, sqlserver, mongodb datasource'ları
│   │   │   ├── generated/             # build-schema.ts çıktısı (gitignored)
│   │   │   └── seed.ts                # demo@tulpar.dev ve admin@tulpar.dev seed scripti
│   │   ├── scripts/                   # build-schema.ts, create-module.ts, export-openapi.ts
│   │   ├── src/
│   │   │   ├── config/                # Zod env doğrulama + sabitler
│   │   │   ├── core/                  # Auth, Prisma/TX/Extensions, Redis, BullMQ, Outbox, WS, S3, Mail, Sentry, OTel
│   │   │   ├── plugins/               # request-id, auth, swagger
│   │   │   ├── modules/               # auth, users, devices, files, app-config, purchases, audit
│   │   │   ├── jobs/                  # Periyodik bakım işleri (session/outbox/orphan temizliği)
│   │   │   ├── container.ts           # Awilix DI konteyneri
│   │   │   ├── routes.ts, app.ts, server.ts # Fastify app, route kayıtları ve HTTP listen
│   │   │   ├── main.ts & worker.ts    # HTTP API ve BullMQ worker giriş noktaları
│   │   └── test/                      # unit/ ve int/ (SQLite + PostgreSQL Testcontainers)
│   └── mobile/
│       ├── app/                       # İnce Expo Router dosyaları (sadece screen re-export + force-update)
│       ├── assets/                    # İkon, splash ve statik medya dosyaları
│       ├── src/
│       │   ├── config/                # Zod env doğrulama + sabitler
│       │   ├── core/                  # api, auth (SecureStore), realtime (WS), query, errors, notifications, uploads, purchases, i18n, mmkv, ota
│       │   ├── theme/                 # Unistyles tokens, light/dark, runtime theme switcher
│       │   ├── components/            # Feature-bağımsız UI kit (ui/, form/, layout/, feedback/)
│       │   ├── features/              # auth/, profile/, onboarding/, settings/, paywall/
│       │   ├── hooks/, types/, utils/ # Paylaşılan mobil hook, tip ve yardımcılar
│       │   └── providers/             # AppProviders (Query, i18n, BottomSheet, RuntimeEffects)
│       ├── test/                      # core/ ve features/ testleri
│       ├── app.config.ts              # APP_VARIANT dinamik Expo konfigürasyonu
│       ├── babel.config.js            # Unistyles + Worklets eklentileri
│       ├── jest.config.js & jest.setup.ts
│       ├── metro.config.js            # Monorepo root & pnpm çözünürlüğü
│       └── eas.json                   # development / staging / production profilleri
└── scripts/
    ├── db-use.ts                      # .env içinde DB_PROVIDER geçişi ve şema derleme
    └── create-feature.ts              # Mobil feature + test/ scaffold üreticisi
```

---

## Expo ile Kullanım: Expo Go Değil, Development Build!

**Bu proje Expo'nun tam native geliştirme modeli olan Development Build (`expo-dev-client`) ile çalışır.**

- **Neden Expo Go değil?** `@react-native-google-signin/google-signin`, `react-native-mmkv`, `react-native-unistyles`, `react-native-purchases`, `@sentry/react-native` ve `expo-notifications` native iOS/Android kodu içerir; Expo Go binary'si bu kütüphaneleri barındırmaz.
- **3 Ortam Ayrımı (`APP_VARIANT`):**
  - `development` → `com.tulpar.mrb.dev` (yerel API `http://127.0.0.1:3001`)
  - `staging` → `com.tulpar.mrb.staging` (`https://staging-api.tulpar.dev`)
  - `production` → `com.tulpar.mrb` (`https://api.tulpar.dev`)
- **Nasıl Çalışır?**
  1. Cihazınıza/simülatörünüze bir kez Development Build kurulur:
     ```bash
     APP_VARIANT=development pnpm --filter @tulpar/mobile exec npx expo prebuild --clean
     pnpm --filter @tulpar/mobile ios   # veya android / pnpm build:mobile:dev
     ```
  2. Sonraki günlerde günlük geliştirme standart Fast Refresh akışıyla yürütülür (`pnpm dev:mobile` veya backend + worker ile birlikte `pnpm dev`).
  3. Native bağımlılık eklenmediği sürece JS/TS/UI/i18n değişiklikleri **EAS Update** (`pnpm update:staging` / `pnpm update:prod`) ile OTA dağıtılır. `app.config.ts` içindeki `runtimeVersion: { policy: 'fingerprint' }` eski native binary'lere uyumsuz OTA inmesini önler.

> **Önemli (Fiziksel Cihaz / Android Emülatör Ağ Adresi):** `127.0.0.1:3001` yalnızca iOS Simülatör üzerinden doğrudan çalışır. Android Emülatörde `http://10.0.2.2:3001` / `ws://10.0.2.2:3001`, fiziksel telefonda ise bilgisayarınızın LAN IP'sini (`.env` içinde `API_URL` ve `WS_URL`) verin.

---

## Önkoşullar ve Hızlı Başlangıç

### Önkoşullar

- **Node.js `>= 22`** ve **`pnpm >= 9`**
- **Docker & Docker Compose** (PostgreSQL/MySQL/MSSQL/MongoDB + Redis + MinIO + Mailpit için önerilen yol) — _Docker yoksa hızlı yerel deneme için `sqlite` profiliyle başlayabilirsiniz._
- **Native Mobil Kurulumu:** iOS için Xcode + CocoaPods, Android için Android Studio + SDK (veya bulutta `eas build`)

### Adım 1: Kurulum ve Ortam Değişkenleri

```bash
cd tulpar-mrb
pnpm install
cp .env.example .env
```

Üretim dışı testlerde `.env` içindeki `JWT_ACCESS_SECRET` ve `JWT_REFRESH_SECRET` değerleri en az 32 karakter olmalıdır.

### Adım 2: Veritabanı ve Altyapı Servislerini Başlatma

**Seçenek A — Önerilen Tam Yerel Altyapı (Docker Compose + PostgreSQL):**

```bash
pnpm infra:up             # PostgreSQL:5432, Redis:6379, MinIO:9000/9001, Mailpit:1025/8025
pnpm db:use postgresql    # .env DB_PROVIDER=postgresql ve şema derleme
pnpm db:generate          # Prisma Client üretimi
pnpm db:migrate:dev       # İlk migration oluşturma ve uygulama
pnpm db:seed              # demo@tulpar.dev ve admin@tulpar.dev (Password123!)
```

- MinIO arayüzü: `http://127.0.0.1:9001` (`minioadmin` / `minioadmin`)
- Mailpit e-posta kutusu: `http://127.0.0.1:8025`
- API OpenAPI (Scalar) dokümantasyonu (API çalışırken): `http://127.0.0.1:3001/docs`

**Seçenek B — Docker Olmadan Hızlı SQLite Başlangıcı:**

```bash
pnpm db:use sqlite
pnpm db:generate
pnpm db:push
pnpm db:seed
```

_(Not: Worker/queue ve pub/sub için tam deneyim adına Redis önerilir; Redis yoksa `RealtimePubSub` yerel in-process bus ile ayakta kalmaya devam eder.)_

### Adım 3: Uygulamaları Çalıştırma

```bash
pnpm dev                  # Turbo ile API (3001) + Worker + Mobile dev-client
# veya ayrı ayrı:
pnpm dev:api
pnpm dev:worker
pnpm dev:mobile
```

---

## Kilit Konularda Nasıl İlerlenmeli? (Geliştirici Rehberi)

### 1. Yeni Bir Özelliği Uçtan Uca Ekleme (Contract → API → Mobile)

Yeni bir alan (örneğin `orders`) eklerken **elle dosya kopyalamayın**, şu sırayı izleyin:

1. **Üreticileri çalıştırın:**
   ```bash
   pnpm module:create orders     # API modülü + contract + Prisma modeli + test/unit/orders.service.test.ts
   pnpm feature:create orders    # Mobil feature + test/features/orders/orders.test.tsx
   ```
2. **Sözleşmeyi kesinleştirin (`packages/contracts/src/orders.contract.ts`):**
   - `body`, `params`, `query`, `response` şemalarını tanımlayın ve `packages/contracts/src/index.ts` içinden dışa aktarın.
   - `packages/api-client/src/create-client.ts` içine `orders` endpoint çağrılarını bağlayın (hem API hem mobil tipleri buradan alır).
3. **Veritabanı & DI bağlantısı (`apps/api`):**
   - `apps/api/prisma/models/orders.prisma` modelini düzenleyin → `pnpm db:migrate:dev` (veya MongoDB ise `pnpm db:push`) çalıştırın.
   - `apps/api/src/container.ts` içine `ordersRepository`, `ordersService` kayıtlarını; `apps/api/src/routes.ts` içine `registerOrdersRoutes` çağrısını ekleyin.
   - Tüm repository sorgularında `userId` sahiplik filtresi uygulayın; çoklu yazmaları `withTransaction` içine alın.
4. **Mobil bağlantı (`apps/mobile`):**
   - API çağrılarını **yalnızca** `src/features/orders/api/orders.api.ts` içinde `@tulpar/api-client` üzerinden yazın.
   - TanStack Query hook'larını `hooks/`, ekranları `screens/`, dışa açılan sembolleri `index.ts` içine koyun; `app/(app)/orders.tsx` ise 1–3 satırlık re-export olsun.
5. **Doğrulama:** `pnpm lint && pnpm typecheck && pnpm test && pnpm build`.

### 2. Veritabanı Sağlayıcısı Değiştirme ve Taşınabilirlik (`Prisma 7`)

- Modeller **her zaman** `apps/api/prisma/models/*.prisma` içinde yazılır; doğrudan `prisma/generated/` dosyalarını düzenlemeyin.
- Başka bir veritabanına geçmek için:
  ```bash
  pnpm db:use mysql        # seçenekler: postgresql | mysql | sqlite | sqlserver | mongodb
  pnpm db:generate
  pnpm db:migrate:dev      # MongoDB profilinde migration yerine: pnpm db:push
  ```
- Diğer Compose veritabanı profillerini ayağa kaldırmak için `infra/compose/docker-compose.<provider>.yml` overlay dosyalarını kullanın (`postgres`, `mysql`, `mssql`, `mongo`). MongoDB transaction desteği için tek düğümlü replica set (`rs0`) `docker-compose.mongo.yml` içinde hazırdır.
- **Taşınabilirlik kuralları:** Native `enum`, `Json`, scalar array (`String[]`), `autoincrement()`, `ObjectId` ve para için `Decimal` kullanılmaz; tüm ID'ler UUIDv7 olmalıdır. Ayrıntılar: [docs/db-portability.md](docs/db-portability.md), [docs/data-model.md](docs/data-model.md) ve [ADR 0002](docs/adr/0002-prisma-multi-db-portability.md).

### 3. Auth, Refresh Token Rotasyonu ve Sosyal Giriş

- Mobil tarafta JWT access/refresh token'ları **yalnızca** `expo-secure-store` içinde saklanır; kullanıcı tercihi/önbellek verileri `MMKV`'de tutulur.
- `apps/mobile/src/core/api/auth-interceptor.ts` eşzamanlı 401 hatalarını **single-flight** kuyrukla tek `/api/v1/auth/refresh` çağrısında birleştirir. Backend (`AuthService`) eski refresh token'ı rotate eder; iptal edilmiş bir token yeniden sunulursa tüm token ailesini (`familyId`) iptal eder (`TOKEN_REUSE_DETECTED`).
- Google (`GOOGLE_CLIENT_IDS`) ve Apple (`APPLE_BUNDLE_ID`) token'ları mobilden ham `idToken`/`identityToken` olarak API'ye gönderilir ve backend'de JWKS/nonce doğrulaması yapılır. Misafir oturumların kalıcı hesaba bağlanması `/api/v1/auth/link-email` üzerinden çalışır.

### 4. Gerçek Zamanlı Senkronizasyon (WebSocket + Redis Pub/Sub)

- Herhangi bir servis veri değiştirdiğinde `RealtimePubSub.publish({ type, userId, entity, payload })` yayınlar; multi-instance API node'ları Redis üzerinden senkronize kalır.
- Mobilde `useRealtimeInvalidate` (`src/core/realtime/use-realtime-invalidate.ts`) kullanıcı giriş yaptığında `/ws` bağlantısını açar, gelen olaya göre TanStack Query cache'ini günceller/invalidate eder ve uygulama arka plana geçtiğinde bağlantıyı kapatır.

### 5. Dosya Yükleme ve Arka Plan İşleri (S3 / MinIO + BullMQ)

- Görseller API üzerinden geçirilmez: mobil `uploadResizedAvatar` (`src/core/uploads/upload.ts`) ile görseli küçültüp `/api/v1/files/presign` ister, doğrudan MinIO/S3 presigned URL'ye `PUT` atar ve ardından `/api/v1/files/:id/confirm` çağırır.
- Confirm edilmemiş eski kayıtlar, süresi dolmuş refresh token family kayıtları ve soft-delete edilmiş kullanıcıların kalıcı silinmesi `apps/api/src/worker.ts` + `src/jobs/maintenance.job.ts` tarafından yürütülür.

### 6. Abonelik (RevenueCat), Push ve Force Update

- **RevenueCat:** Mobilde satın alma tamamlandıktan sonra yetki kaynağı backend'dir. `POST /api/v1/webhooks/revenuecat` (`REVENUECAT_WEBHOOK_SECRET` bearer korumalı + `IdempotencyKey` transaction'lı) `Entitlement` tablosunu günceller ve `/ws` üzerinden mobildeki `me` sorgusunu tetikler.
- **Push:** Girişte `/api/v1/devices` ile `expo-notifications` token'ı kaydedilir, çıkışta silinir; geçersiz token'lar backend `PushService` tarafından otomatik temizlenir.
- **Force Update & Flags:** `.env` / sunucudaki `MIN_SUPPORTED_VERSION_IOS` ve `MIN_SUPPORTED_VERSION_ANDROID` değerleri altındaki mobil sürümler açılışta `GET /api/v1/app-config` kontrolüyle `app/force-update.tsx` ekranına yönlendirilir.

---

## Test, Kalite ve Komut Referansı

```bash
# Kod kalitesi & sözleşme derleme
pnpm lint                  # ESLint flat config + mimari sınır kuralları (0 uyarı)
pnpm lint:fix              # ESLint otomatik düzeltme
pnpm format                # Prettier tüm repo formatlama
pnpm format:check          # Prettier biçim kontrolü
pnpm typecheck             # Tüm workspace paketlerinde strict tsc
pnpm build                 # @tulpar/contracts + @tulpar/api-client + @tulpar/api derleme
pnpm docs:export           # apps/api/openapi.json (OpenAPI 3.0) çıktısı

# Testler (hepsi test/ klasörlerinde)
pnpm test                  # Tüm birim testler (@tulpar/contracts, @tulpar/api-client, @tulpar/api, @tulpar/mobile)
pnpm test:unit             # API + ortak paket unit testleri
pnpm test:int              # SQLite gerçek DB + Fastify inject entegrasyon testi (Docker varsa Postgres de)
pnpm test:int:all-dbs      # Testcontainers çoklu DB matrisi (Docker gerekir)
pnpm e2e                   # Maestro E2E akışları (.maestro/auth-flow.yaml, onboarding.yaml)

# Altyapı, Veritabanı & Üreticiler
pnpm infra:up / infra:down # Docker Compose servislerini başlatır / durdurur
pnpm db:use <provider>     # .env provider değiştir + şemayı derle
pnpm db:schema <provider>  # Portable linter + schema.prisma üret
pnpm db:migrate:deploy     # Production migration uygular
pnpm db:studio             # Prisma Studio açar
pnpm module:create <ad>    # Backend modülü + contract + model + unit test üret
pnpm feature:create <ad>   # Mobil feature + test/features/<ad> üret

# EAS Build & OTA Güncelleme
pnpm build:mobile:dev      # Development client build
pnpm build:mobile:staging  # Staging build
pnpm build:mobile:prod     # Production store build
pnpm update:staging        # Staging OTA update
pnpm update:prod           # Production OTA update
```

---

## Yayınlama & App Store / Google Play Kontrol Listesi

Ayrıntılı release ve rollback adımları için [Release Runbook](docs/runbooks/release.md) ve mimari karar kayıtlarına ([ADR 0001](docs/adr/0001-monorepo-and-contracts.md), [ADR 0002](docs/adr/0002-prisma-multi-db-portability.md), [ADR 0003](docs/adr/0003-custom-auth-realtime-observability.md)) bakın:

- **Backend & Worker Deploy:** `.github/workflows/api-deploy.yml` Docker image build (`infra/docker/api.Dockerfile`, `worker.Dockerfile`) öncesi/sırasında migration adımını ayrı çalıştırır (`prisma migrate deploy`).
- **Mobil Build & OTA:** `.github/workflows/eas-build.yml` tag bazlı `staging`/`production` build üretir; `.github/workflows/eas-update.yml` yalnızca JS değişikliklerinde OTA gönderir.
- **Zorunlu Mağaza Gereksinimleri:**
  - **Hesap Silme:** Ayarlar → `DELETE /api/v1/users/me` (anında soft-delete + session iptali + worker kalıcı temizlik).
  - **Sign in with Apple:** Google Sign-In bulunduğu için iOS'ta aktif (`ios.usesAppleSignIn: true` + backend JWKS doğrulama).
  - **Privacy Manifest, ATT & KVKK:** `app.config.ts` içinde `ios.privacyManifests` tanımlıdır; PostHog ve hata izleme kullanıcı rızası / ATT izni verilmeden tracking başlatmaz; Privacy Policy, Terms ve KVKK bağlantıları Ayarlar'da erişilebilirdir.

---

## 🚀 CLI Kullanımı ve Sürümleme (Roadmap)

Bu şablon doğrudan klonlanabileceği gibi **`create-tulpar` CLI** üzerinden tekli proje veya full-stack kombinasyon (Backend + Web + Mobil) olarak da başlatılabilir:

```bash
npx create-tulpar my-app --template tulpar-mrb
```

- **Mevcut Durum:** CLI şu aşamada doğrudan `main` dalının en güncel halini çeker.
- **Planlanan Geliştirme (Tag Bazlı Sürümleme):** İleriki geliştirme aşamasında tüm `tulpar-*` repolarında Git tag/release bazlı sürümleme (`v1.0.0` vb.) devreye alınacak; CLI üzerinden belirli bir sürüm etiketine sabitleme desteği eklenecektir.

---

## 📄 Lisans

Bu proje [MIT Lisansı](LICENSE) altında lisanslanmıştır. Ticari veya kişisel tüm projelerinizde serbestçe kullanabilir, değiştirebilir ve dağıtabilirsiniz.
