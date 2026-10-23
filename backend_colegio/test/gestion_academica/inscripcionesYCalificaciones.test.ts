import { afterEach, describe, expect, it } from 'vitest';
import { InscripcionController } from '../../src/controllers/inscripcionController';
import { CalificacionController } from '../../src/controllers/calificacionController';
import {
  crearServicioDeUsuariosFalso,
  crearTokenDeUsuario,
  hacerPeticion,
  levantarServidorDePrueba,
  type PermisoDePrueba,
  type ServidorDePrueba,
} from '../ayudas/servidorDePrueba';

describe('Inscripciones y calificaciones: registro del avance académico de los alumnos', () => {
  let servidor: ServidorDePrueba;
  let notasGuardadas: unknown[];

  afterEach(async () => {
    await servidor.cerrar();
  });

  async function levantarConPermisos(permisos: PermisoDePrueba[]) {
    notasGuardadas = [];
    const servicioDeInscripcionesFalso = {
      obtenerInscripciones: async () => [{ id_inscripcion: 1, id_alumno: 'A001' }],
      crearInscripcion: async () => 10,
    };
    const servicioDeCalificacionesFalso = {
      guardarNotas: async (_inscripcion: number, _bimestre: number, notas: unknown[]) => {
        notasGuardadas.push(...notas);
      },
    };
    servidor = await levantarServidorDePrueba({
      controladores: [InscripcionController, CalificacionController],
      servicios: {
        inscripcionService: servicioDeInscripcionesFalso,
        calificacionService: servicioDeCalificacionesFalso,
        // Los reportes en PDF no se usan en estas pruebas.
        alumnosInscritosReporte: {},
        boletaAlumnoReporte: {},
        calificacionesGradoReporte: {},
        usuarioService: crearServicioDeUsuariosFalso({ permisos }),
      },
    });
  }

  it('lista las inscripciones a quien tiene permiso de ver', async () => {
    await levantarConPermisos([{ modulo: 'inscripciones', accion: 'ver' }]);

    const respuesta = await hacerPeticion(servidor.direccion, 'GET', '/inscripciones', {
      token: crearTokenDeUsuario(),
    });

    expect(respuesta.estado).toBe(200);
    expect(respuesta.cuerpo).toHaveLength(1);
  });

  it('inscribe a un alumno cuando el usuario tiene permiso de crear', async () => {
    await levantarConPermisos([{ modulo: 'inscripciones', accion: 'crear' }]);

    const respuesta = await hacerPeticion(servidor.direccion, 'POST', '/inscripciones', {
      token: crearTokenDeUsuario(),
      cuerpo: { id_alumno: 'A001', id_grado_seccion: 3, fecha_inscripcion: '2026-01-15' },
    });

    expect(respuesta.estado).toBe(201);
    expect(respuesta.cuerpo.id_inscripcion).toBe(10);
  });

  it('guarda las notas del bimestre cuando el usuario tiene permiso de registrar calificaciones', async () => {
    await levantarConPermisos([{ modulo: 'calificaciones', accion: 'registrar' }]);

    const respuesta = await hacerPeticion(servidor.direccion, 'POST', '/calificaciones', {
      token: crearTokenDeUsuario(),
      cuerpo: { id_inscripcion: 10, bimestre: 1, notas: [{ id_materia: 1, nota: 85 }] },
    });

    expect(respuesta.estado).toBe(200);
    expect(notasGuardadas).toHaveLength(1);
  });

  it('no guarda ninguna nota si el usuario solo puede consultar calificaciones', async () => {
    await levantarConPermisos([{ modulo: 'calificaciones', accion: 'ver' }]);

    const respuesta = await hacerPeticion(servidor.direccion, 'POST', '/calificaciones', {
      token: crearTokenDeUsuario(),
      cuerpo: { id_inscripcion: 10, bimestre: 1, notas: [{ id_materia: 1, nota: 85 }] },
    });

    expect(respuesta.estado).toBe(403);
    expect(notasGuardadas).toHaveLength(0);
  });
});
