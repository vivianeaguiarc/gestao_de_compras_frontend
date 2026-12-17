import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  // Entende o atalho "@/" definido no tsconfig.json.
  resolve: { tsconfigPaths: true },
  test: {
    // Simula o navegador, para renderizar os componentes.
    environment: 'jsdom',
    setupFiles: ['./vitest.setup.ts'],
  },
});
