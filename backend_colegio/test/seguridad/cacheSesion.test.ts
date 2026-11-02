import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { GET, before, route } from 'awilix-express';
import type { Request, Response } from 'express';
import { requierePermiso } from '../../src/services/middlewares/autorizacion.middleware';
import { cacheSesion } from '../../src/common/cache/cacheSesion';
import { UsuarioService } from '../../src/services/usuario.service';
import {
  crearTokenDeUsuario,
  hacerPeticion,
  levantarServidorDePrueba,
  type ServidorDePrueba,
} from '../ayudas/servidorDePrueba';

@route('/ejemplo')
class ControladorDeEjemplo {
  @route('/consultar')
  @GET()
  @before(requierePermiso('alumnos', 'ver'))
  public consultar(_req: Request, res: Response) {
    res.status(200).send({ message: 'Consulta realizada' });
  }
}

// Servicio de usuarios que cuenta cuántas veces se le pregunta por la cuenta y los permisos.
function crearServicioContador(cuentaActiva: boolean) {
  const llamadas = { cuenta: 0, permisos: 0 };
  const servicio = {
    usuarioEstaActivo: async () => {
      llamadas.cuenta++;
      return cuentaActiva;
    },
    obtenerPermisosEfectivos: async () => {
      llamadas.permisos++;
      return [{ modulo: 'alumnos', accion: 'ver' }];
    },
    obtenerUsuarioPorId: async () => ({ id_rol: 1 }),
  };
  return { servicio, llamadas };
}

describe('Caché de sesión y permisos', () => {
  let servidor: ServidorDePrueba;

  // El resto de las pruebas corre con la caché apagada (SESION_CACHE_SEGUNDOS=0 en vitest.config);
  // aquí se enciende solo para estas pruebas y se vuelve a apagar y vaciar al terminar.
  beforeEach(() => {
    process.env.SESION_CACHE_SEGUNDOS = '60';
    cacheSesion.invalidarTodo();
  });

  afterEach(async () => {
    process.env.SESION_CACHE_SEGUNDOS = '0';
    cacheSesion.invalidarTodo();
    await servidor?.cerrar();
  });

  async function levantar(cuentaActiva: boolean) {
    const { servicio, llamadas } = crearServicioContador(cuentaActiva);
    servidor = await levantarServidorDePrueba({
      controladores: [ControladorDeEjemplo],
      servicios: { usuarioService: servicio },
    });
    return llamadas;
  }

  it('consulta la cuenta y los permisos una sola vez en peticiones seguidas', async () => {
    const llamadas = await levantar(true);
    const token = crearTokenDeUsuario();

    for (let i = 0; i < 3; i++) {
      const respuesta = await hacerPeticion(servidor.direccion, 'GET', '/ejemplo/consultar', { token });
      expect(respuesta.estado).toBe(200);
    }

    expect(llamadas).toEqual({ cuenta: 1, permisos: 1 });
  });

  it('vuelve a consultar después de invalidar la caché', async () => {
    const llamadas = await levantar(true);
    const token = crearTokenDeUsuario();

    await hacerPeticion(servidor.direccion, 'GET', '/ejemplo/consultar', { token });
    cacheSesion.invalidarTodo();
    await hacerPeticion(servidor.direccion, 'GET', '/ejemplo/consultar', { token });

    expect(llamadas).toEqual({ cuenta: 2, permisos: 2 });
  });

  it('nunca guarda una cuenta desactivada: se verifica en cada intento', async () => {
    const llamadas = await levantar(false);
    const token = crearTokenDeUsuario();

    const primera = await hacerPeticion(servidor.direccion, 'GET', '/ejemplo/consultar', { token });
    const segunda = await hacerPeticion(servidor.direccion, 'GET', '/ejemplo/consultar', { token });

    expect(primera.estado).toBe(401);
    expect(segunda.estado).toBe(401);
    expect(llamadas.cuenta).toBe(2);
  });

  it('no guarda nada cuando la caché está apagada (SESION_CACHE_SEGUNDOS=0)', async () => {
    process.env.SESION_CACHE_SEGUNDOS = '0';
    const llamadas = await levantar(true);
    const token = crearTokenDeUsuario();

    await hacerPeticion(servidor.direccion, 'GET', '/ejemplo/consultar', { token });
    await hacerPeticion(servidor.direccion, 'GET', '/ejemplo/consultar', { token });

    expect(llamadas).toEqual({ cuenta: 2, permisos: 2 });
  });

  it('desactivar un usuario desde el servicio borra la caché al instante', async () => {
    const llamadas = await levantar(true);
    const token = crearTokenDeUsuario();
    await hacerPeticion(servidor.direccion, 'GET', '/ejemplo/consultar', { token });
    expect(cacheSesion.cuentaActiva(1)).toBe(true);

    const repositorioFalso: any = {
      obtenerUsuarioPorId: async () => ({ id_usuario: 2, id_rol: 1 }),
      desactivarUsuario: async () => undefined,
    };
    const servicioReal = new UsuarioService(repositorioFalso, {} as any, {} as any);
    await servicioReal.desactivarUsuario(2, {} as any, 'Motivo de prueba');

    expect(cacheSesion.cuentaActiva(1)).toBe(false);
    expect(cacheSesion.permisos(1)).toBeUndefined();
    await hacerPeticion(servidor.direccion, 'GET', '/ejemplo/consultar', { token });
    expect(llamadas).toEqual({ cuenta: 2, permisos: 2 });
  });
});
