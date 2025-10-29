import { fileURLToPath } from 'node:url'
import { defineConfig, mergeConfig } from 'vitest/config'
import viteConfig from './vite.config'

const resolvePath = (path: string) => fileURLToPath(new URL(path, import.meta.url))

export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      globals: true,
      environment: 'jsdom',
      setupFiles: ['./src/test-utils/vitest.setup.ts'],
      include: ['src/**/*.{test,spec}.{ts,tsx}'],
      exclude: ['node_modules', 'dist', '.idea', '.git', '.cache', 'e2e'],
      coverage: {
        provider: 'v8',
        reporter: ['text', 'json', 'html', 'lcov'],
        exclude: [
          'node_modules/',
          'src/test-utils/',
          '**/*.d.ts',
          '**/*.config.*',
          '**/mockData/',
          'dist/',
          'e2e/',
          '**/*.test.{ts,tsx}',
          '**/*.spec.{ts,tsx}',
        ],
        thresholds: {
          lines: 70,
          functions: 70,
          branches: 70,
          statements: 70,
        },
      },
      mockReset: true,
      restoreMocks: true,
      clearMocks: true,
    },
    resolve: {
      alias: {
        '@': resolvePath('./src'),
      },
    },
  })
)
