import { afterEach, describe, expect, it, vi } from 'vitest';
import express from 'express';
import jwt from 'jsonwebtoken';
import type { AddressInfo } from 'node:net';
import { crearTokenDeUsuario, hacerPeticion } from '../ayudas/servidorDePrueba';

const LIMITE_DE_PRUEBA = 3;

// El límite se lee al cargar el módulo, por eso se importa después de fijar la variable.
async function levantarConLimitador() {
  vi.stubEnv('LIMITE_SOLICITUDES_POR_MINUTO', String(LIMITE_DE_PRUEBA));
  vi.resetModules();
  const { limitadorGeneral } = await import('../../src/services/middlewares/limitadorGeneral.middleware');

  const aplicacion = express();
  aplicacion.use(limitadorGeneral);
  aplicacion.get('/ruta', (_req, res) => {
    res.status(200).send({ message: 'ok' });
  });
  const servidor = await new Promise<import('node:http').Server>((resolver) => {
    const instancia = aplicacion.listen(0, '127.0.0.1', () => resolver(instancia));
  });
  const { port } = servidor.address() as AddressInfo;
  return { direccion: `http://127.0.0.1:${port}`, servidor };
}

describe('Limitador general de solicitudes', () => {
  let cerrar: (() => void) | undefined;

  afterEach(() => {
    cerrar?.();
    vi.unstubAllEnvs();
  });

  async function levantar() {
    const { direccion, servidor } = await levantarConLimitador();
    cerrar = () => servidor.close();
    return direccion;
  }

  async function peticiones(direccion: string, cantidad: number, token?: () => string | undefined) {
    const estados: number[] = [];
    for (let i = 0; i < cantidad; i++) {
      const respuesta = await hacerPeticion(direccion, 'GET', '/ruta', { token: token?.() });
      estados.push(respuesta.estado);
    }
    return estados;
  }

  it('bloquea por IP a quien no trae sesión al superar el límite', async () => {
    const direccion = await levantar();

    const estados = await peticiones(direccion, LIMITE_DE_PRUEBA + 1);

    expect(estados).toEqual([200, 200, 200, 429]);
  });

  it('cuenta aparte a cada usuario con sesión, aunque compartan la misma IP', async () => {
    const direccion = await levantar();
    const tokenA = crearTokenDeUsuario({ id_usuario: 1 });
    const tokenB = crearTokenDeUsuario({ id_usuario: 2 });

    const estadosA = await peticiones(direccion, LIMITE_DE_PRUEBA, () => tokenA);
    const estadosB = await peticiones(direccion, LIMITE_DE_PRUEBA, () => tokenB);

    expect(estadosA).toEqual([200, 200, 200]);
    expect(estadosB).toEqual([200, 200, 200]);
  });

  it('un mismo usuario con sesión sí se bloquea al superar su propio límite', async () => {
    const direccion = await levantar();
    const token = crearTokenDeUsuario({ id_usuario: 1 });

    const estados = await peticiones(direccion, LIMITE_DE_PRUEBA + 1, () => token);

    expect(estados).toEqual([200, 200, 200, 429]);
  });

  it('no se evade el límite inventando tokens falsos distintos en cada petición', async () => {
    const direccion = await levantar();
    let contador = 0;
    const tokenFalso = () => jwt.sign({ id_usuario: ++contador }, 'clave-de-un-atacante');

    const estados = await peticiones(direccion, LIMITE_DE_PRUEBA + 1, tokenFalso);

    expect(estados).toEqual([200, 200, 200, 429]);
  });
});
