export const queryKeys = {
  all: ['app'] as const,
  appConfig: () => ['app-config'] as const,
  profile: {
    me: () => ['profile', 'me'] as const,
  },
  feature: (name: string) => [name] as const,
};
