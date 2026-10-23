import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import api from '@/services/api';
import GestionAlumno from '@/views/gestionAlumnos/GestionAlumno.vue';
import {
  cerrarSesion,
  existeBotonConTexto,
  existeBotonConTitulo,
  iniciarSesionConPermisos,
  mostrarPantalla,
  pantallaContieneTexto,
  simularRespuestasDelServidor,
} from '../ayudas/pantallas';

// El servidor real no se usa: toda petición de la pantalla se responde con datos de prueba.
vi.mock('@/services/api', () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), put: vi.fn(), delete: vi.fn() },
}));

const alumnoActivo = {
  id_alumno: 'A001',
  nombre: 'Ana',
  apellido: 'López',
  cui: '1234567890101',
  genero: 'F',
  estado: 'activo',
};

describe('Pantalla de alumnos: cada botón aparece solo si el usuario tiene el permiso', () => {
  beforeEach(() => {
    simularRespuestasDelServidor(api, { '/alumnos': [alumnoActivo] });
  });

  afterEach(() => {
    cerrarSesion();
  });

  it('muestra la lista de alumnos y el botón "Nuevo Estudiante" a quien puede ver y crear', async () => {
    iniciarSesionConPermisos([
      { modulo: 'alumnos', accion: 'ver' },
      { modulo: 'alumnos', accion: 'crear' },
    ]);

    const pantalla = await mostrarPantalla(GestionAlumno);

    expect(pantallaContieneTexto(pantalla, 'Ana López')).toBe(true);
    expect(existeBotonConTexto(pantalla, 'Nuevo Estudiante')).toBe(true);
  });

  it('oculta la lista y avisa que no hay acceso a quien no tiene permiso de ver', async () => {
    iniciarSesionConPermisos([{ modulo: 'alumnos', accion: 'crear' }]);

    const pantalla = await mostrarPantalla(GestionAlumno);

    expect(pantallaContieneTexto(pantalla, 'No tienes permiso para ver el listado de estudiantes')).toBe(true);
    expect(pantallaContieneTexto(pantalla, 'Ana López')).toBe(false);
  });

  it('oculta el botón "Nuevo Estudiante" a quien no tiene permiso de crear', async () => {
    iniciarSesionConPermisos([{ modulo: 'alumnos', accion: 'ver' }]);

    const pantalla = await mostrarPantalla(GestionAlumno);

    expect(existeBotonConTexto(pantalla, 'Nuevo Estudiante')).toBe(false);
  });

  it('muestra el botón de editar solo a quien tiene permiso de editar', async () => {
    iniciarSesionConPermisos([
      { modulo: 'alumnos', accion: 'ver' },
      { modulo: 'alumnos', accion: 'editar' },
    ]);
    const pantallaConPermiso = await mostrarPantalla(GestionAlumno);
    const veEditarConPermiso = existeBotonConTitulo(pantallaConPermiso, 'Editar');
    pantallaConPermiso.unmount();

    iniciarSesionConPermisos([{ modulo: 'alumnos', accion: 'ver' }]);
    const pantallaSinPermiso = await mostrarPantalla(GestionAlumno);
    const veEditarSinPermiso = existeBotonConTitulo(pantallaSinPermiso, 'Editar');

    expect(veEditarConPermiso).toBe(true);
    expect(veEditarSinPermiso).toBe(false);
  });

  it('muestra "Desactivar" a quien puede desactivar y no le muestra "Activar" en un alumno activo', async () => {
    iniciarSesionConPermisos([
      { modulo: 'alumnos', accion: 'ver' },
      { modulo: 'alumnos', accion: 'desactivar' },
    ]);

    const pantalla = await mostrarPantalla(GestionAlumno);

    expect(existeBotonConTitulo(pantalla, 'Desactivar')).toBe(true);
    expect(existeBotonConTitulo(pantalla, 'Activar')).toBe(false);
  });
});
