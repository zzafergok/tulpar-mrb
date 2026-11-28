import js from '@eslint/js';
import expoConfig from 'eslint-config-expo/flat.js';
import globals from 'globals';
import tseslint from 'typescript-eslint';

const MOBILE_FEATURE_INTERNAL_PATTERNS = [
  {
    group: ['@/features/*/*', '@/features/*/**/*', '!@/features/*/index', '!@/features/*/index.ts'],
    message:
      'Features may only import other features via their public barrel (@/features/<feature>).',
  },
];

const MOBILE_API_FORBIDDEN_PATTERNS = [
  {
    group: ['@tulpar/api-client', '@/core/api/*'],
    message: 'Backend calls are restricted to src/features/*/api/*.api.ts and src/core/api/**.',
  },
];

const API_PRISMA_FORBIDDEN_PATTERNS = [
  {
    group: ['@prisma/client', '@/generated/prisma*', '**/generated/prisma*'],
    message: 'Prisma may only be imported inside *.repository.ts and src/core/database/**.',
  },
];

const API_MODULE_INTERNAL_PATTERNS = [
  {
    group: ['@modules/*/*', '@modules/*/**/*', '!@modules/*/index', '!@modules/*/index.js'],
    message: 'API modules may only import other modules via their public index.',
  },
];

export function createWorkspaceEslintConfig() {
  return tseslint.config(
    {
      ignores: [
        '**/node_modules/**',
        '**/dist/**',
        '**/.expo/**',
        'apps/mobile/ios/**',
        'apps/mobile/android/**',
        'apps/api/prisma/generated/**',
        'apps/api/src/generated/**',
        'coverage/**',
      ],
    },
    js.configs.recommended,
    ...tseslint.configs.recommended,
    {
      files: ['apps/mobile/**/*.{ts,tsx}'],
      extends: [expoConfig],
      rules: {
        'import/no-unresolved': 'off',
        'no-console': ['warn', { allow: ['warn', 'error'] }],
      },
    },
    {
      files: ['apps/api/**/*.ts', 'packages/**/*.ts', 'scripts/**/*.ts'],
      languageOptions: {
        globals: globals.node,
      },
    },
    {
      files: [
        '**/*.config.js',
        '**/*.config.mjs',
        '**/*.cjs',
        'apps/mobile/jest.setup.ts',
        'apps/mobile/test/**/*',
      ],
      languageOptions: {
        globals: {
          ...globals.node,
          ...globals.jest,
        },
      },
      rules: {
        '@typescript-eslint/no-require-imports': 'off',
      },
    },
    // Mobile boundary rules
    {
      files: ['apps/mobile/app/**/*.{ts,tsx}'],
      rules: {
        'no-restricted-imports': [
          'error',
          {
            patterns: [
              ...MOBILE_API_FORBIDDEN_PATTERNS,
              {
                group: [
                  '@/features/*/api/*',
                  '@/features/*/hooks/*',
                  '@/features/*/components/*',
                  '@/features/*/schemas',
                ],
                message: 'Route files may only re-export screens from src/features/*/screens/*.',
              },
            ],
          },
        ],
      },
    },
    {
      files: [
        'apps/mobile/src/components/**/*.{ts,tsx}',
        'apps/mobile/src/features/**/screens/**/*.{ts,tsx}',
        'apps/mobile/src/features/**/components/**/*.{ts,tsx}',
        'apps/mobile/src/features/**/hooks/**/*.{ts,tsx}',
      ],
      rules: {
        'no-restricted-imports': [
          'error',
          {
            patterns: [...MOBILE_API_FORBIDDEN_PATTERNS, ...MOBILE_FEATURE_INTERNAL_PATTERNS],
          },
        ],
        'no-restricted-globals': [
          'error',
          {
            name: 'fetch',
            message: 'Use @tulpar/api-client inside features/*/api/*.api.ts instead of raw fetch.',
          },
        ],
      },
    },
    // API boundary rules
    {
      files: ['apps/api/src/**/*.ts'],
      ignores: [
        'apps/api/src/**/*.repository.ts',
        'apps/api/src/core/database/**/*.ts',
        'apps/api/prisma/**/*.ts',
      ],
      rules: {
        'no-restricted-imports': [
          'error',
          {
            patterns: [...API_PRISMA_FORBIDDEN_PATTERNS, ...API_MODULE_INTERNAL_PATTERNS],
          },
        ],
      },
    },
    {
      files: ['apps/api/src/**/*.ts'],
      ignores: ['apps/api/src/config/env.ts', 'apps/api/src/core/observability/tracing.ts'],
      rules: {
        'no-restricted-properties': [
          'error',
          {
            object: 'process',
            property: 'env',
            message: 'Read environment variables only via src/config/env.ts.',
          },
        ],
      },
    },
    {
      files: ['**/*.{ts,tsx}'],
      rules: {
        '@typescript-eslint/no-unused-vars': [
          'error',
          { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
        ],
        '@typescript-eslint/consistent-type-imports': ['error', { prefer: 'type-imports' }],
      },
    },
  );
}
