import { afterEach, describe, expect, it } from 'vitest';
import jwt from 'jsonwebtoken';
import { GET, route } from 'awilix-express';
import type { Request, Response } from 'express';
import {
  crearServicioDeUsuariosFalso,
  crearTokenDeUsuario,
  hacerPeticion,
  levantarServidorDePrueba,
  type ServidorDePrueba,
} from '../ayudas/servidorDePrueba';

// Controlador mínimo: solo sirve para comprobar si la petición logró pasar la autenticación.
@route('/ruta-protegida')
class ControladorProtegido {
  @GET()
  public consultar(_req: Request, res: Response) {
    res.status(200).send({ message: 'Acceso concedido' });
  }
}

describe('Autenticación: el sistema solo atiende a usuarios con sesión válida', () => {
  let servidor: ServidorDePrueba;

  afterEach(async () => {
    await servidor.cerrar();
  });

  async function levantarConCuenta(cuentaActiva: boolean) {
    servidor = await levantarServidorDePrueba({
      controladores: [ControladorProtegido],
      servicios: { usuarioService: crearServicioDeUsuariosFalso({ cuentaActiva }) },
    });
  }

  it('rechaza con 401 la petición que no trae token', async () => {
    await levantarConCuenta(true);

    const respuesta = await hacerPeticion(servidor.direccion, 'GET', '/ruta-protegida');

    expect(respuesta.estado).toBe(401);
    expect(respuesta.cuerpo.message).toBe('Token no proporcionado');
  });

  it('rechaza con 401 un token falso o manipulado', async () => {
    await levantarConCuenta(true);
    const tokenFirmadoConOtraClave = jwt.sign({ id_usuario: 1 }, 'clave-de-un-atacante');

    const respuesta = await hacerPeticion(servidor.direccion, 'GET', '/ruta-protegida', {
      token: tokenFirmadoConOtraClave,
    });

    expect(respuesta.estado).toBe(401);
    expect(respuesta.cuerpo.message).toBe('Token inválido o expirado');
  });

  it('rechaza con 401 aunque el token sea válido si la cuenta fue desactivada', async () => {
    await levantarConCuenta(false);

    const respuesta = await hacerPeticion(servidor.direccion, 'GET', '/ruta-protegida', {
      token: crearTokenDeUsuario(),
    });

    expect(respuesta.estado).toBe(401);
  });

  it('permite el acceso con un token válido de una cuenta activa', async () => {
    await levantarConCuenta(true);

    const respuesta = await hacerPeticion(servidor.direccion, 'GET', '/ruta-protegida', {
      token: crearTokenDeUsuario(),
    });

    expect(respuesta.estado).toBe(200);
  });
});
