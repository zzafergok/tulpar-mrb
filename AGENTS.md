# AGENTS.md — TULPAR-MRB (React Native + Expo + Custom Backend) Mimari & Üretim Kuralları

> **Değişmez Test Konumu Kuralı:** Tüm test dosyaları yalnızca ilgili çalışma alanının `test/` klasöründe tutulur (`apps/api/test/`, `apps/mobile/test/`, `packages/contracts/test/`, `packages/api-client/test/`). `src/` veya feature/modül klasörleri içine `__tests__/` klasörü ya da `.test.*` / `.spec.*` dosyası oluşturulamaz.

Bu doküman; `tulpar-mrb` monorepo şablonunda çalışan AI ajanları ve geliştiriciler için mimari sınırları, Prisma 7 çoklu veritabanı taşınabilirlik kurallarını, Fastify 5 / BullMQ backend ilkelerini, Expo / React Native standartlarını, test disiplinini ve store/production yayın kurallarını belirler.

---

## 1. Katı Mimari Sınırlar & Yapının Korunması (ESLint ile Denetlenir)

1. **Tek Kaynak Sözleşmeler (`packages/contracts` & `packages/api-client`):**
   - Her endpoint (`method`, `path`, `params?`, `query?`, `body?`, `response`), error envelope, pagination ve WebSocket event şeması `@tulpar/contracts` içinde Zod ile tanımlanır.
   - `apps/api` route'ları (`fastify-type-provider-zod`) ve `@tulpar/api-client` bu sözleşmelerden beslenir; elle DTO veya endpoint yolu tekrarı yasaktır.
2. **`apps/mobile/app/` Sadece İnce Route Dosyaları İçerir:**
   - Her route dosyası `src/features/<feature>/screens/` altındaki ekranı re-export eder (`1–3` satır).
   - Route dosyalarında veri çekme, form mantığı, API çağrısı veya business logic yazılamaz.
3. **Mobil API Erişimi Yalnızca `api/*.api.ts` ve `src/core/` İçindedir:**
   - Ekranlar, bileşenler ve hook'lar doğrudan `fetch` veya `@tulpar/api-client` import edemez (`eslint.config.mjs` `no-restricted-imports` hatası verir).
   - Tüm HTTP çağrıları `apps/mobile/src/features/<feature>/api/*.api.ts` veya `apps/mobile/src/core/` üzerinden `@tulpar/api-client` aracılığıyla yapılır.
4. **Feature İzolasyonu (Barrel Export Zorunluluğu):**
   - Feature'lar birbirlerinin iç dosyalarını (`api/`, `hooks/`, `components/`, `schemas.ts`) import edemez; dışarıya yalnızca `src/features/<feature>/index.ts` üzerinden açılır.
   - `src/core/` altyapı içindir (iş mantığı barındırmaz); `src/components/` feature-bağımsız UI kit'tir.
5. **Durum ve Depolama Ayrımı (Server vs Client vs Secure Storage):**
   - **TanStack Query:** Tüm sunucu verileri, `GET /api/v1/app-config` ve entitlement/profil sorguları Query cache'inde yaşar; MMKV persister ile çevrimdışı desteklenir.
   - **Zustand (`auth.store.ts`, `Toast.tsx`):** Sadece client/UI/session durumu içindir; sunucu kayıtları Zustand'a kopyalanmaz.
   - **Depolama Ayrımı:** Hassas olmayan ayarlar ve Query önbelleği `react-native-mmkv` içinde; access/refresh JWT token'ları ise **mutlaka** `expo-secure-store` (Keychain / Keystore) içinde tutulur. Token'lar MMKV'ye veya loglara yazılamaz.
6. **Backend Katmanlaşması & Prisma Sınırları (`apps/api`):**
   - Katman sırası: `routes -> controller -> service -> repository -> Prisma`.
   - Prisma (`generated/prisma/*`) yalnızca `*.repository.ts` ve `src/core/database/**` içinde import edilebilir (ESLint `no-restricted-imports` kuralı). Servisler Prisma tiplerini dışarı sızdırmaz; mapper kullanır.
   - Kullanıcıya ait tüm repository sorguları sahiplik filtresi (`where: { userId }` veya `where: { id: userId, deletedAt: null }`) uygular; yetki ve rol kontrolleri route `preHandler` (`requireAuth`, `requireRole`) + service katmanında doğrulanır.
   - `process.env` yalnızca `src/config/env.ts` (ve OpenTelemetry `src/core/observability/tracing.ts`) içinde okunabilir.

---

## 2. Dosya Boyutu, Bölme, Üreticiler & Test Klasörü Kuralları (Zorunlu)

- **Maksimum 250 Satır Kuralı:** Üretilen dosyalar (`src/generated/`) dışında `src/` altındaki hiçbir `.ts` / `.tsx` dosyası **250 satırı geçemez**. 200 satıra yaklaşan ekran, servis veya bileşenler mantıksal alt modüllere (`components/`, `hooks/`, `api/`, yardımcılar) ayrılır.
- **Test Klasörü Kuralı:**
  - API birim testleri: `apps/api/test/unit/`
  - API entegrasyon & Testcontainers testleri: `apps/api/test/int/`
  - Mobil birim/bileşen testleri: `apps/mobile/test/core/`, `apps/mobile/test/features/<feature>/`
  - Sözleşme & API client testleri: `packages/contracts/test/`, `packages/api-client/test/`
  - E2E akışları: `.maestro/`
- **Kod Üreticileri (Generator Akışı):**
  - Yeni backend modülü için elle dosya kopyalamak yerine `pnpm module:create <kebab-name>` çalıştırılmalı (`apps/api/src/modules/<name>/`, `packages/contracts/src/<name>.contract.ts`, `apps/api/prisma/models/<name>.prisma`, `apps/api/test/unit/<name>.service.test.ts`), ardından modül `src/container.ts` ve `src/routes.ts` içine bağlanmalıdır.
  - Yeni mobil feature için `pnpm feature:create <kebab-name>` çalıştırılmalıdır; kaynak kodu `apps/mobile/src/features/<name>/`, testi ise `apps/mobile/test/features/<name>/` altına üretilir.
- **Barrel Dosyaları:** Her API modülü ve mobil feature kökünde kontrollü dışa aktarım sağlayan `index.ts` bulunmalıdır.

---

## 3. Backend, Prisma 7 Çoklu Veritabanı & Altyapı Standartları (`apps/api`)

1. **Prisma 7 Taşınabilir Şema Kuralları:**
   - Modeller tek kaynak olarak `apps/api/prisma/models/*.prisma` içinde yazılır; provider blokları `apps/api/prisma/providers/*.prisma` dosyalarındadır.
   - `pnpm db:schema` (`apps/api/scripts/build-schema.ts`) şema birleştirme öncesinde portability linter çalıştırır ve `apps/api/prisma/generated/<provider>/schema.prisma` çıktısını üretir. `apps/api/prisma.config.ts` aktif `DB_PROVIDER` değerine göre şema ve `prisma/migrations/<provider>/` klasörünü seçer.
   - **Yasaklar:** Native `enum`, `Json` tipi, scalar array (`String[]`), `autoincrement()`, `ObjectId` sentaksı, para birimleri için `Decimal` (bunun yerine minor integer kuruş/cent kullanılır) ve `src/core/database/portable.ts` dışında raw SQL yazımı yasaktır.
   - Tüm primary key'ler UUIDv7 (`@default(uuid(7)) /// @mongo-map _id`) standardına uymalıdır.
2. **Transaction, Outbox & Idempotency Disiplini:**
   - Birden fazla tabloyu etkileyen yazmalar `withTransaction` (`src/core/database/transaction.ts`) içinde çalıştırılır; repository'ler `getDbClient(this.prisma)` kullanarak aktif transaction'a otomatik katılır.
   - Harici yan etkiler (`OutboxService`) aynı transaction içinde kuyruğa yazılır; webhook ve mutasyonlarda tekrarlı işleme karşı `IdempotencyKey` (`verifyBearerWebhook` ve `core/security/idempotency.ts`) korunur.
3. **DI, Realtime, Soft-Delete & Worker:**
   - Tüm repository, servis ve controller bağımlılıkları Awilix konteynerine (`src/container.ts`) kaydedilir.
   - Realtime olaylar doğrudan sokete değil `RealtimePubSub` (Redis Pub/Sub + yerel `EventBus`) üzerinden yayımlanır; kimlik doğrulamalı `/ws` sunucusu olayları ilgili kullanıcıya iletir.
   - Kullanıcı hesapları önce `softDeleteExtension` kapsamındaki `deletedAt` ile soft-delete edilir ve aktif session'lar anında iptal edilir; süresi dolmuş kayıtlar/yetim dosyalar BullMQ worker (`src/worker.ts`, `src/jobs/maintenance.job.ts`) tarafından temizlenir.
4. **Hata Yönetimi, Gözlemlenebilirlik & OpenAPI:**
   - Tüm hatalar `globalErrorHandler` + `mapPrismaError` üzerinden kanonik `@tulpar/contracts` error envelope ve `ERROR_CODES` yapısına çevrilir; `x-request-id` her logda (`Pino`) ve Sentry (`@sentry/node`) bildiriminde taşınır.
   - Yeni veya değişen route'lar sonrasında Swagger/OpenAPI çıktısı `pnpm docs:export` ile doğrulanabilmelidir.

---

## 4. React Native & Expo Mühendislik Standartları (`apps/mobile`)

### A. Expo Dev Build, Prebuild & Native Modüller

- **Expo Go Kullanılmaz:** Proje `@react-native-google-signin/google-signin`, `react-native-mmkv`, `react-native-unistyles`, `react-native-purchases`, `@sentry/react-native` ve `expo-notifications` içerdiğinden yalnızca **Expo Prebuild + Development Build** (`expo-dev-client`) ile çalışır.
- **3 Ayrı Ortam (`APP_VARIANT`):** `app.config.ts` üzerinde `development` (`com.tulpar.mrb.dev`), `staging` (`com.tulpar.mrb.staging`) ve `production` (`com.tulpar.mrb`) profilleri ayrı API/WS uçlarına ve bundle kimliklerine ayrılmıştır. Dev ortamından prod verisine bağlanılamaz.
- **Babel & Metro Disiplini:**
  - `apps/mobile/babel.config.js` içinde `['react-native-unistyles/plugin', { root: 'src' }]` ve son sırada `'react-native-worklets/plugin'` korunmalıdır.
  - `apps/mobile/metro.config.js` pnpm monorepo `watchFolders`, `nodeModulesPaths` ve `unstable_enablePackageExports` çözümlemesini bozmamalıdır.
- **New Architecture & Hermes:** React Native 0.88+ New Architecture varsayılan aktiftir; eklenecek her third-party kütüphanenin New Architecture/TurboModule veya Nitro uyumluluğu doğrulanmalıdır.

### B. OTA Güncellemeler (`expo-updates`) & Force Update

- **`runtimeVersion: { policy: 'fingerprint' }`:** Native kodu değişen güncellemelerin eski binary'lere OTA ile inmesini engellemek için fingerprint politikası değiştirilemez.
- **Güvenli OTA Sarmalayıcısı:** `src/core/app-state/ota-updates.ts` (`Updates.isEnabled` guard'ı ile) dev build'lerde çökme olmadan diagnostics ve güncelleme kontrolü sağlar.
- **Zorunlu Güncelleme:** `GET /api/v1/app-config` üzerinden gelen `minSupportedVersion` altındaki sürümler açılışta `useForceUpdateRequired` kontrolüyle `app/force-update.tsx` ekranına yönlendirilir.

### C. Performans & Kaynak Hijyeni

- **Liste Render'ı:** Büyük veya büyüyebilir listelerde `ScrollView` / `FlatList` yerine `@shopify/flash-list` (`FlashList`) kullanılmalıdır.
- **Görsel Önbellekleme & Boyutlandırma:** Ağ görselleri `expo-image` ile önbelleklenmelidir; yükleme öncesi görseller `uploadResizedAvatar` (`src/core/uploads/upload.ts`, `expo-image-manipulator`) ile yeniden boyutlandırılıp presigned PUT URL üzerinden yüklenir.
- **Re-render Hijyeni:** Zustand store'larından her zaman atomic selector (`useAuthStore((s) => s.status)`) ile okuma yapılır.
- **WebSocket Yaşam Döngüsü:** `useRealtimeInvalidate` yalnızca `status === 'signedIn'` iken bağlanır, arka plana geçişte (`AppState === 'background'`) bağlantıyı kapatır ve unmount sırasında tüm abonelikleri temizler.

### D. UI/UX, Tema & Erişilebilirlik (a11y)

- **Tasarım Tokenları (Hardcoded Değer Yasağı):** Bileşenlerde doğrudan hex renk veya keyfi px sayısı yazılamaz; Unistyles `theme.colors`, `theme.spacing`, `theme.radius`, `theme.typography` kullanılmalıdır.
- **Light / Dark Tema:** Sistem teması varsayılan olarak takip edilir (`adaptiveThemes: true`); manuel seçim `setThemePreference` üzerinden MMKV'de saklanır.
- **Ekran İskeleti & Klavye:** Tüm ekranlar `Screen` (`SafeAreaView` + `KeyboardAvoidingView` + `keyboardShouldPersistTaps="handled"`) kullanır; yükleme (`LoadingState`), boş (`EmptyState`), hata (`ErrorState`) ve çevrimdışı (`OfflineBanner`) durumları eksiksiz ele alınır.
- **Erişilebilirlik (Minimum 44pt):** Tüm tıklanabilir bileşenler en az `44x44 pt` (`theme.minTouchTarget`) dokunma alanına, `accessibilityRole` ve anlamlı `accessibilityLabel` değerine sahip olmalıdır. Dynamic Type ölçeklenmesinde metinler kesilmemeli veya taşmamalıdır.
- **Çoklu Dil (`i18n`) & Hata Eşleme:** Kullanıcıya gösterilen tüm metinler `i18next` (`tr` varsayılan, `en` fallback) üzerinden okunur; `tr` ve `en` anahtar eşitliği `apps/mobile/test/core/i18n/i18n-parity.test.ts` ile otomatik test edilir. API hata kodları `toErrorKey` (`src/core/errors/api-error-map.ts`) üzerinden çevrilir.

### E. Güvenlik, Gizlilik & Store Gereksinimleri (App Store & Google Play)

- **Hesap Silme (App Store Zorunluluğu):** Kullanıcı Ayarlar ekranından onay diyaloğu ile `DELETE /api/v1/users/me` çağrısını yaparak hesabını hemen devre dışı bırakıp oturumlarını sonlandırabilmeli; worker kalıcı veri temizliğini tamamlamalıdır.
- **Sign in with Apple & Sosyal Giriş:** Başka sosyal giriş (`GoogleSignin`) bulunduğu için iOS'ta Sign in with Apple zorunludur (`app.config.ts` içinde `usesAppleSignIn: true`) ve ID/identity token'lar backend'de JWKS/nonce ile doğrulanır. Anonymous oturumun e-posta ile bağlanması (`POST /api/v1/auth/link-email`) desteklenir.
- **Single-Flight Token Yenileme:** `auth-interceptor.ts` 401 yanıtlarında refresh token rotasyonunu tek uçuşta (`single-flight`) çalıştırır; yenileme başarısız olursa `expo-secure-store` ve Auth store temizlenir.
- **Webhook & Entitlement Güvenliği:** RevenueCat webhook'u (`POST /api/v1/webhooks/revenuecat`) bearer secret + idempotent Prisma transaction kullanır; mobil istemci kendi başına entitlement yetkisi yazamaz.
- **Privacy Manifest, ATT & KVKK:** `app.config.ts` içindeki `ios.privacyManifests` güncel tutulur; PostHog ve hata izleme kullanıcı rızası / iOS ATT izni olmadan tracking başlatmaz; Privacy Policy, Terms ve KVKK bağlantıları Ayarlar'da erişilebilirdir.
- **Push Token Yaşam Döngüsü:** `expo-notifications` token'ı `/api/v1/devices` (`POST`) üzerinden kaydedilir, çıkış (`signOut`) sırasında `/api/v1/devices` (`DELETE`) ile kaldırılır ve geçersiz `DeviceNotRegistered` token'ları `PushService` tarafından otomatik silinir.

---

## 5. Zorunlu Doğrulama Akışı

Kod değişikliği veya refactoring sonrasında aşağıdaki kontroller **0 hata ve 0 uyarı** ile tamamlanmadan iş bitmiş sayılmaz:

```bash
pnpm lint                       # ESLint flat config + mimari sınır kuralları (--max-warnings 0)
pnpm typecheck                  # Turborepo üzerinden tüm workspace paketleri (strict tsc)
pnpm build                      # Contracts + api-client + API production derleme kontrolü
pnpm test                       # Contracts + api-client + API unit + mobile Jest/RNTL (test/ klasörleri)
pnpm test:int                   # SQLite gerçek DB + Fastify inject entegrasyon testi (Docker varsa Postgres de)
pnpm db:schema <provider>       # Prisma 7 portability kontrolü (postgresql, mysql, sqlite, sqlserver, mongodb)
pnpm docs:export                # OpenAPI 3.0 spec doğrulaması (apps/api/openapi.json)
```

> Çoklu veritabanı Testcontainers matrisi (`pnpm test:int:all-dbs`) ve E2E akışları (`pnpm e2e`) Docker/Maestro kurulu yerel ortamda veya CI'da çalıştırılır.
