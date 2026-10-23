import { afterEach, describe, expect, it } from 'vitest';
import { AutenticacionController } from '../../src/controllers/autenticacionController';
import { hacerPeticion, levantarServidorDePrueba, type ServidorDePrueba } from '../ayudas/servidorDePrueba';

describe('Inicio de sesión: protección contra intentos indebidos', () => {
  let servidor: ServidorDePrueba;

  afterEach(async () => {
    await servidor.cerrar();
  });

  // Servicio simulado: acepta solo al usuario "maria" con la contraseña correcta.
  async function levantarServidorDeLogin() {
    const servicioDeAutenticacionFalso = {
      login: async (usuario: string, contrasena: string) => {
        if (usuario === 'maria' && contrasena === 'contrasena-correcta-123') {
          return { token: 'token-de-prueba', message: 'Login exitoso' };
        }
        throw new Error('Contraseña incorrecta');
      },
    };
    servidor = await levantarServidorDePrueba({
      controladores: [AutenticacionController],
      servicios: { autenticacionService: servicioDeAutenticacionFalso },
      exigirToken: false,
    });
  }

  it('entrega un token cuando el usuario y la contraseña son correctos', async () => {
    await levantarServidorDeLogin();

    const respuesta = await hacerPeticion(servidor.direccion, 'POST', '/login', {
      cuerpo: { nombre_usuario: 'maria', password: 'contrasena-correcta-123' },
    });

    expect(respuesta.estado).toBe(200);
    expect(respuesta.cuerpo.token).toBeTruthy();
  });

  it('responde el mismo mensaje genérico sin importar si falló el usuario o la contraseña', async () => {
    await levantarServidorDeLogin();

    const conContrasenaIncorrecta = await hacerPeticion(servidor.direccion, 'POST', '/login', {
      cuerpo: { nombre_usuario: 'maria', password: 'otra-contrasena' },
    });
    const conUsuarioInexistente = await hacerPeticion(servidor.direccion, 'POST', '/login', {
      cuerpo: { nombre_usuario: 'usuario-que-no-existe', password: 'otra-contrasena' },
    });

    expect(conContrasenaIncorrecta.estado).toBe(401);
    expect(conUsuarioInexistente.estado).toBe(401);
    expect(conContrasenaIncorrecta.cuerpo.message).toBe(conUsuarioInexistente.cuerpo.message);
  });

  it('rechaza con 400 una petición con datos incompletos', async () => {
    await levantarServidorDeLogin();

    const respuesta = await hacerPeticion(servidor.direccion, 'POST', '/login', {
      cuerpo: { nombre_usuario: 'maria' },
    });

    expect(respuesta.estado).toBe(400);
  });

  it('bloquea con 429 al usuario después de 5 intentos fallidos seguidos', async () => {
    await levantarServidorDeLogin();
    const intentoFallido = () =>
      hacerPeticion(servidor.direccion, 'POST', '/login', {
        cuerpo: { nombre_usuario: 'usuario-atacado', password: 'contrasena-equivocada' },
      });

    const estadosDeLosPrimerosCincoIntentos = [];
    for (let intento = 1; intento <= 5; intento++) {
      estadosDeLosPrimerosCincoIntentos.push((await intentoFallido()).estado);
    }
    const sextoIntento = await intentoFallido();

    expect(estadosDeLosPrimerosCincoIntentos).toEqual([401, 401, 401, 401, 401]);
    expect(sextoIntento.estado).toBe(429);
  });
});
