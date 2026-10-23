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
