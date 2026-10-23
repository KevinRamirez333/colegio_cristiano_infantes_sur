import { afterEach, describe, expect, it } from 'vitest';
import { GET, PATCH, before, route } from 'awilix-express';
import type { Request, Response } from 'express';
import { requierePermiso } from '../../src/services/middlewares/autorizacion.middleware';
import {
  crearServicioDeUsuariosFalso,
  crearTokenDeUsuario,
  hacerPeticion,
  levantarServidorDePrueba,
  type PermisoDePrueba,
  type ServidorDePrueba,
} from '../ayudas/servidorDePrueba';

// Controlador mínimo con las tres formas en que el sistema protege sus rutas.
@route('/ejemplo')
class ControladorDeEjemplo {
  // Forma simple: un módulo y una acción.
  @route('/consultar')
  @GET()
  @before(requierePermiso('alumnos', 'ver'))
  public consultar(_req: Request, res: Response) {
    res.status(200).send({ message: 'Consulta realizada' });
  }

  // Forma con alternativas: basta con tener cualquiera de los permisos.
  @route('/selector')
  @GET()
  @before(requierePermiso(['inscripciones', 'ver'], ['suspensiones', 'crear']))
  public selector(_req: Request, res: Response) {
    res.status(200).send({ message: 'Selector entregado' });
  }

  // Forma dinámica: la acción exigida depende de lo que pide el usuario (activar o desactivar).
  @route('/estado')
  @PATCH()
  @before(requierePermiso('alumnos', (req: Request) => (req.body.activo ? 'activar' : 'desactivar')))
  public cambiarEstado(_req: Request, res: Response) {
    res.status(200).send({ message: 'Estado cambiado' });
  }
}

describe('Autorización: el sistema solo ejecuta la acción si el usuario tiene el permiso', () => {
  let servidor: ServidorDePrueba;

  afterEach(async () => {
    await servidor.cerrar();
  });

  async function levantarConPermisos(permisos: PermisoDePrueba[]) {
    servidor = await levantarServidorDePrueba({
      controladores: [ControladorDeEjemplo],
      servicios: { usuarioService: crearServicioDeUsuariosFalso({ permisos }) },
    });
  }

  it('ejecuta la acción cuando el usuario tiene el permiso requerido', async () => {
    await levantarConPermisos([{ modulo: 'alumnos', accion: 'ver' }]);

    const respuesta = await hacerPeticion(servidor.direccion, 'GET', '/ejemplo/consultar', {
      token: crearTokenDeUsuario(),
    });

    expect(respuesta.estado).toBe(200);
  });

  it('responde 403 cuando el usuario no tiene el permiso requerido', async () => {
    await levantarConPermisos([{ modulo: 'alumnos', accion: 'crear' }]);

    const respuesta = await hacerPeticion(servidor.direccion, 'GET', '/ejemplo/consultar', {
      token: crearTokenDeUsuario(),
    });

    expect(respuesta.estado).toBe(403);
    expect(respuesta.cuerpo.message).toBe('No tiene permisos para realizar esta acción');
  });

  it('no distingue mayúsculas ni espacios al comparar el permiso', async () => {
    await levantarConPermisos([{ modulo: ' Alumnos ', accion: 'VER' }]);

    const respuesta = await hacerPeticion(servidor.direccion, 'GET', '/ejemplo/consultar', {
      token: crearTokenDeUsuario(),
    });

    expect(respuesta.estado).toBe(200);
  });

  it('en rutas con permisos alternativos basta con tener uno de ellos', async () => {
    await levantarConPermisos([{ modulo: 'suspensiones', accion: 'crear' }]);

    const respuesta = await hacerPeticion(servidor.direccion, 'GET', '/ejemplo/selector', {
      token: crearTokenDeUsuario(),
    });

    expect(respuesta.estado).toBe(200);
  });

  it('exige el permiso de activar o de desactivar según lo que el usuario pide', async () => {
    await levantarConPermisos([{ modulo: 'alumnos', accion: 'activar' }]);
    const token = crearTokenDeUsuario();

    const alActivar = await hacerPeticion(servidor.direccion, 'PATCH', '/ejemplo/estado', {
      token,
      cuerpo: { activo: true },
    });
    const alDesactivar = await hacerPeticion(servidor.direccion, 'PATCH', '/ejemplo/estado', {
      token,
      cuerpo: { activo: false },
    });

    expect(alActivar.estado).toBe(200);
    expect(alDesactivar.estado).toBe(403);
  });
});
