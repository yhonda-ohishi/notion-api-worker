import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    setupFiles: ['./src/test/mocks/setup.ts'],
    poolOptions: {
      workers: {
        wrangler: { configPath: './wrangler.jsonc' },
        miniflare: {
          bindings: {
            NOTION_API_KEY: 'test-notion-api-key',
            VECTOR_DB_API_URL: 'https://test-vector-db.workers.dev',
            VECTOR_DB_API_KEY: 'test-vector-api-key',
          },
        },
      },
    },
    pool: '@cloudflare/vitest-pool-workers',
    coverage: {
      provider: 'istanbul',
      reporter: ['text', 'json', 'html'],
      exclude: [
        'node_modules/',
        'test/',
        '*.config.ts',
        'worker-configuration.d.ts',
      ],
    },
  },
});