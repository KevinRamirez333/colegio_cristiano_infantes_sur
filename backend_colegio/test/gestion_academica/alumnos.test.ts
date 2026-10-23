import { afterEach, describe, expect, it } from 'vitest';
import { AlumnoController } from '../../src/controllers/alumnoController';
import {
  crearServicioDeUsuariosFalso,
  crearTokenDeUsuario,
  hacerPeticion,
  levantarServidorDePrueba,
  type PermisoDePrueba,
  type ServidorDePrueba,
} from '../ayudas/servidorDePrueba';

const alumnosRegistrados = [
  { id_alumno: 'A001', nombre: 'Ana', apellido: 'López' },
  { id_alumno: 'A002', nombre: 'Luis', apellido: 'Pérez' },
];

const datosDeAlumnoNuevo = {
  id_alumno: 'A003',
  nombre: 'Carla',
  apellido: 'Gómez',
  cui: '1234567890101',
  fecha_nacimiento: '2015-03-10',
  genero: 'F',
  direccion: 'Zona 1',
};

describe('Gestión de alumnos: consultar y administrar la información de los estudiantes', () => {
  let servidor: ServidorDePrueba;

  afterEach(async () => {
    await servidor.cerrar();
  });

  async function levantarConPermisos(permisos: PermisoDePrueba[]) {
    const servicioDeAlumnosFalso = {
      obtenerAlumnos: async () => alumnosRegistrados,
      obtenerAlumnoPorId: async (id: string) => alumnosRegistrados.find((alumno) => alumno.id_alumno === id) ?? null,
      crearAlumno: async (alumno: { id_alumno: string }) => alumno.id_alumno,
    };
    servidor = await levantarServidorDePrueba({
      controladores: [AlumnoController],
      servicios: {
        alumnoService: servicioDeAlumnosFalso,
        usuarioService: crearServicioDeUsuariosFalso({ permisos }),
      },
    });
  }

  it('entrega la lista de alumnos a quien tiene permiso de ver', async () => {
    await levantarConPermisos([{ modulo: 'alumnos', accion: 'ver' }]);

    const respuesta = await hacerPeticion(servidor.direccion, 'GET', '/alumnos', { token: crearTokenDeUsuario() });

    expect(respuesta.estado).toBe(200);
    expect(respuesta.cuerpo).toHaveLength(2);
  });

  it('responde 404 cuando se consulta un alumno que no existe', async () => {
    await levantarConPermisos([{ modulo: 'alumnos', accion: 'ver' }]);

    const respuesta = await hacerPeticion(servidor.direccion, 'GET', '/alumnos/A999', { token: crearTokenDeUsuario() });

    expect(respuesta.estado).toBe(404);
  });

  it('registra un alumno nuevo cuando el usuario tiene permiso de crear', async () => {
    await levantarConPermisos([{ modulo: 'alumnos', accion: 'crear' }]);

    const respuesta = await hacerPeticion(servidor.direccion, 'POST', '/alumnos', {
      token: crearTokenDeUsuario(),
      cuerpo: datosDeAlumnoNuevo,
    });

    expect(respuesta.estado).toBe(201);
    expect(respuesta.cuerpo.id_alumno).toBe('A003');
  });

  it('no deja registrar ni consultar alumnos a un usuario sin los permisos necesarios', async () => {
    await levantarConPermisos([{ modulo: 'inscripciones', accion: 'ver' }]);
    const token = crearTokenDeUsuario();

    const alRegistrar = await hacerPeticion(servidor.direccion, 'POST', '/alumnos', {
      token,
      cuerpo: datosDeAlumnoNuevo,
    });
    const alConsultar = await hacerPeticion(servidor.direccion, 'GET', '/alumnos', { token });

    expect(alRegistrar.estado).toBe(403);
    expect(alConsultar.estado).toBe(403);
  });
});
