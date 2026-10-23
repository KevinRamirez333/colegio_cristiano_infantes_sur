import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import api from '@/services/api';
import GestionInscripcion from '@/views/gestionInscripciones/GestionInscripcion.vue';
import GestionCalificacion from '@/views/gestionCalificaciones/GestionCalificacion.vue';
import {
  cerrarSesion,
  existeBotonConTexto,
  existeBotonConTitulo,
  iniciarSesionConPermisos,
  mostrarPantalla,
  pantallaContieneTexto,
  simularRespuestasDelServidor,
} from '../ayudas/pantallas';

vi.mock('@/services/api', () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), put: vi.fn(), delete: vi.fn() },
}));

const inscripcionActiva = {
  id_inscripcion: 1,
  alumno: 'Ana López',
  grado: 'primero',
  seccion: 'A',
  fecha_inscripcion: '2026-01-15',
  estado: 'activo',
};

describe('Pantalla de inscripciones: cada botón aparece solo si el usuario tiene el permiso', () => {
  beforeEach(() => {
    simularRespuestasDelServidor(api, { '/inscripciones': [inscripcionActiva] });
  });

  afterEach(() => {
    cerrarSesion();
  });

  it('muestra las inscripciones y el botón de cambiar de sección a quien puede ver y editar', async () => {
    iniciarSesionConPermisos([
      { modulo: 'inscripciones', accion: 'ver' },
      { modulo: 'inscripciones', accion: 'editar' },
    ]);

    const pantalla = await mostrarPantalla(GestionInscripcion);

    expect(pantallaContieneTexto(pantalla, 'Ana López')).toBe(true);
    expect(existeBotonConTitulo(pantalla, 'Cambiar de sección')).toBe(true);
  });

  it('oculta el botón de cambiar de sección a quien solo puede ver', async () => {
    iniciarSesionConPermisos([{ modulo: 'inscripciones', accion: 'ver' }]);

    const pantalla = await mostrarPantalla(GestionInscripcion);

    expect(existeBotonConTitulo(pantalla, 'Cambiar de sección')).toBe(false);
  });
});

describe('Pantalla de calificaciones: el acceso depende del permiso de ver', () => {
  beforeEach(() => {
    simularRespuestasDelServidor(api, {});
  });

  afterEach(() => {
    cerrarSesion();
  });

  it('avisa que no hay acceso a quien no tiene permiso de ver calificaciones', async () => {
    iniciarSesionConPermisos([{ modulo: 'calificaciones', accion: 'registrar' }]);

    const pantalla = await mostrarPantalla(GestionCalificacion);

    expect(pantallaContieneTexto(pantalla, 'No tienes permiso para ver calificaciones')).toBe(true);
  });

  it('muestra el botón "Generar Reporte" solo a quien tiene permiso de algún reporte', async () => {
    iniciarSesionConPermisos([
      { modulo: 'calificaciones', accion: 'ver' },
      { modulo: 'calificaciones', accion: 'reporte-boleta' },
    ]);
    const pantallaConPermiso = await mostrarPantalla(GestionCalificacion);
    const veReporteConPermiso = existeBotonConTexto(pantallaConPermiso, 'Generar Reporte');
    pantallaConPermiso.unmount();

    iniciarSesionConPermisos([{ modulo: 'calificaciones', accion: 'ver' }]);
    const pantallaSinPermiso = await mostrarPantalla(GestionCalificacion);
    const veReporteSinPermiso = existeBotonConTexto(pantallaSinPermiso, 'Generar Reporte');

    expect(veReporteConPermiso).toBe(true);
    expect(veReporteSinPermiso).toBe(false);
  });
});
