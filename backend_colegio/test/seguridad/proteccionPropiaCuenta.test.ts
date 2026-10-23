import { describe, expect, it, vi } from 'vitest';
import type { NextFunction, Request, Response } from 'express';
import { noSobreSiMismo, noSobreSuPropioRol } from '../../src/services/middlewares/autorizacion.middleware';

// Respuesta simulada que recuerda qué estado y mensaje se enviaron.
function crearRespuestaFalsa() {
  const respuesta = {
    estadoEnviado: 0,
    cuerpoEnviado: undefined as any,
    status(codigo: number) {
      respuesta.estadoEnviado = codigo;
      return respuesta;
    },
    send(cuerpo: unknown) {
      respuesta.cuerpoEnviado = cuerpo;
      return respuesta;
    },
  };
  return respuesta;
}

function crearPeticionFalsa(idUsuarioQueActua: number, idEnLaRuta: number, idRolDelUsuario = 1) {
  return {
    usuario: { id_usuario: idUsuarioQueActua, usuario: 'admin' },
    params: { id: String(idEnLaRuta) },
    path: '/usuarios/x',
    ip: '127.0.0.1',
    container: {
      resolve: () => ({ obtenerUsuarioPorId: async () => ({ id_rol: idRolDelUsuario }) }),
    },
  } as unknown as Request;
}

describe('Protección de privilegios: nadie puede darse más acceso a sí mismo', () => {
  it('bloquea con 403 a un usuario que intenta modificar su propia cuenta', () => {
    const siguiente = vi.fn() as unknown as NextFunction;
    const respuesta = crearRespuestaFalsa();

    noSobreSiMismo()(crearPeticionFalsa(5, 5), respuesta as unknown as Response, siguiente);

    expect(respuesta.estadoEnviado).toBe(403);
    expect(siguiente).not.toHaveBeenCalled();
  });

  it('permite a un usuario modificar la cuenta de otra persona', () => {
    const siguiente = vi.fn() as unknown as NextFunction;
    const respuesta = crearRespuestaFalsa();

    noSobreSiMismo()(crearPeticionFalsa(5, 9), respuesta as unknown as Response, siguiente);

    expect(siguiente).toHaveBeenCalledOnce();
  });

  it('bloquea con 403 a un usuario que intenta editar el rol que tiene asignado', async () => {
    const siguiente = vi.fn() as unknown as NextFunction;
    const respuesta = crearRespuestaFalsa();
    const rolDelUsuario = 3;

    await noSobreSuPropioRol()(
      crearPeticionFalsa(5, rolDelUsuario, rolDelUsuario),
      respuesta as unknown as Response,
      siguiente,
    );

    expect(respuesta.estadoEnviado).toBe(403);
    expect(siguiente).not.toHaveBeenCalled();
  });

  it('permite a un usuario editar un rol distinto al que tiene asignado', async () => {
    const siguiente = vi.fn() as unknown as NextFunction;
    const respuesta = crearRespuestaFalsa();

    await noSobreSuPropioRol()(crearPeticionFalsa(5, 8, 3), respuesta as unknown as Response, siguiente);

    expect(siguiente).toHaveBeenCalledOnce();
  });
});
