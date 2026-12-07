/// <reference types="vitest/config" />
import { defineConfig } from 'vite';

// The game is index.html + src/game/main.js; images live in public/img. Serverless functions live in api/.
export default defineConfig({
  base: '/',
  test: { environment: 'node', include: ['tests/**/*.test.ts'] },
});
