import { defineConfig } from 'vitest/config';

export default defineConfig({
  oxc: { decorator: { legacy: true } },
  test: {
    environment: 'node',
    include: ['test/**/*.test.ts'],
    // Variables que el código del sistema espera encontrar al firmar y validar tokens.
    env: {
      JWT_SECRET: 'clave-secreta-solo-para-pruebas',
      JWT_EXPIRES: '3600',
      LOG_LEVEL: 'silent',
    },
  },
});
