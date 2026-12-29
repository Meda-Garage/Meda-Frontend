import { configDefaults, defineConfig, mergeConfig } from 'vitest/config';
import viteConfig from './vite.config.ts';

export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      exclude: [...configDefaults.exclude, 'e2e/**'],
      globals: true,
      environment: 'jsdom',
      setupFiles: './tests/setup.ts',
      restoreMocks: true,
      unstubEnvs: true,
      env: {
        VITE_API_URL: 'http://localhost:3000/api/v1',
        VITE_APP_ENV: 'test',
      },
      coverage: {
        provider: 'v8',
        include: ['src/**/*.{ts,tsx}'],
        exclude: ['src/main.tsx', 'src/components/ui/**', 'src/**/*.d.ts'],
        reporter: ['text', 'html', 'lcov'],
      },
    },
  })
);
