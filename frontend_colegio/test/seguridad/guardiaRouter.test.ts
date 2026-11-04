import { afterEach, describe, expect, it } from 'vitest';
import router from '@/router';
import { cerrarSesion, iniciarSesionConPermisos } from '../ayudas/pantallas';

// Simula que el usuario inició sesión: guarda un token y sus permisos.
function iniciarSesion(permisos: { modulo: string; accion: string }[]) {
  sessionStorage.setItem('token', 'token-de-prueba');
  iniciarSesionConPermisos(permisos);
}

describe('Navegación protegida: el sistema controla a qué pantallas se puede entrar', () => {
  afterEach(async () => {
    cerrarSesion();
    await router.push('/').catch(() => {});
  });

  it('envía al inicio de sesión a quien intenta entrar a una pantalla sin haber iniciado sesión', async () => {
    cerrarSesion();

    await router.push('/menu/gestion-alumnos');

    expect(router.currentRoute.value.path).toBe('/');
  });

  it('permite entrar a la pantalla de alumnos a quien tiene permisos de ese módulo', async () => {
    iniciarSesion([{ modulo: 'alumnos', accion: 'ver' }]);

    await router.push('/menu/gestion-alumnos');

    expect(router.currentRoute.value.path).toBe('/menu/gestion-alumnos');
  });

  it('impide entrar a la pantalla de alumnos a quien no tiene ningún permiso de ese módulo', async () => {
    iniciarSesion([{ modulo: 'inscripciones', accion: 'ver' }]);
    const pantallaAnterior = router.currentRoute.value.path;

    await router.push('/menu/gestion-alumnos');

    expect(router.currentRoute.value.path).toBe(pantallaAnterior);
    expect(router.currentRoute.value.path).not.toBe('/menu/gestion-alumnos');
  });

  it('no vuelve a mostrar el inicio de sesión a quien ya la tiene iniciada', async () => {
    iniciarSesion([{ modulo: 'alumnos', accion: 'ver' }]);
    await router.push('/menu/gestion-alumnos');

    await router.push('/');

    expect(router.currentRoute.value.path.startsWith('/menu')).toBe(true);
  });
});

describe('Pantalla de entrada al iniciar sesión: nunca queda en blanco', () => {
  afterEach(async () => {
    cerrarSesion();
    await router.push('/').catch(() => {});
  });

  it('lleva al Dashboard a quien tiene acceso a él', async () => {
    iniciarSesion([{ modulo: 'Dashboard', accion: 'ver' }, { modulo: 'alumnos', accion: 'ver' }]);

    await router.push('/menu');

    expect(router.currentRoute.value.path).toBe('/menu/dashboard');
  });

  it('lleva a la primera pantalla permitida del menú a quien no tiene Dashboard', async () => {
    iniciarSesion([{ modulo: 'alumnos', accion: 'ver' }]);

    await router.push('/menu');

    expect(router.currentRoute.value.path).toBe('/menu/gestion-alumnos');
  });

  it('respeta el orden del menú cuando tiene permisos en varias secciones', async () => {
    iniciarSesion([
      { modulo: 'bitacora', accion: 'ver' },
      { modulo: 'alumnos', accion: 'ver' },
    ]);

    await router.push('/menu');

    expect(router.currentRoute.value.path).toBe('/menu/gestion-alumnos');
  });

  it('al entrar como lo hace el inicio de sesión (a /menu) llega a su pantalla y no queda en /menu', async () => {
    iniciarSesion([{ modulo: 'Dashboard', accion: 'Ver' }]);

    await router.push('/menu');

    expect(router.currentRoute.value.fullPath).toBe('/menu/dashboard');
  });

  it('quien ya tiene sesión y abre el inicio de sesión llega a su pantalla, no a /menu en blanco', async () => {
    iniciarSesion([{ modulo: 'alumnos', accion: 'ver' }]);
    await router.push('/menu/gestion-alumnos');
    await router.push('/menu/dashboard').catch(() => {});

    await router.push('/');

    expect(router.currentRoute.value.fullPath).toBe('/menu/gestion-alumnos');
  });

  it('cierra la sesión y vuelve al inicio de sesión si no tiene permiso para ninguna pantalla', async () => {
    iniciarSesion([]);

    await router.push('/menu');

    expect(router.currentRoute.value.path).toBe('/');
    expect(sessionStorage.getItem('token')).toBeNull();
  });
});
