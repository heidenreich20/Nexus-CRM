import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    sequence: {
      concurrent: false, // Run tests sequentially to avoid DB conflicts
    },
  },
});
