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
      // Caché de sesión apagada por defecto: las pruebas de seguridad reutilizan el mismo
      // id de usuario con estados distintos y no deben compartir resultados entre sí.
      SESION_CACHE_SEGUNDOS: '0',
    },
  },
});
