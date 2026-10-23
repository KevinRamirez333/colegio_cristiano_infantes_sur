import express from 'express';
import jwt from 'jsonwebtoken';
import { asValue, createContainer } from 'awilix';
import { controller, scopePerRequest } from 'awilix-express';
import type { AddressInfo } from 'node:net';
import { verificarToken } from '../../src/services/middlewares/autenticacion.middleware';

export interface PermisoDePrueba {
  modulo: string;
  accion: string;
}

export interface OpcionesUsuarioFalso {
  permisos?: PermisoDePrueba[];
  cuentaActiva?: boolean;
}

export interface ServidorDePrueba {
  direccion: string;
  cerrar: () => Promise<void>;
}

// Crea un token firmado igual que lo hace el sistema real al iniciar sesión.
export function crearTokenDeUsuario(datos: { id_usuario?: number; usuario?: string; rol?: string } = {}): string {
  return jwt.sign(
    {
      id_usuario: datos.id_usuario ?? 1,
      id_empleado: 1,
      usuario: datos.usuario ?? 'usuario.prueba',
      rol: datos.rol ?? 'Administrador',
      nombre_empleado: 'Nombre',
      apellido_empleado: 'Apellido',
    },
    process.env.JWT_SECRET as string,
    { algorithm: 'HS256', expiresIn: 3600 },
  );
}

// Servicio de usuarios simulado: responde con los permisos y el estado de cuenta indicados,
// sin consultar la base de datos.
export function crearServicioDeUsuariosFalso(opciones: OpcionesUsuarioFalso = {}) {
  const permisos = opciones.permisos ?? [];
  const cuentaActiva = opciones.cuentaActiva ?? true;
  return {
    usuarioEstaActivo: async () => cuentaActiva,
    obtenerPermisosEfectivos: async () => permisos,
    obtenerUsuarioPorId: async () => ({ id_rol: 1 }),
  };
}

// Levanta una aplicación Express mínima con el mismo orden que la real: contenedor de
// dependencias, lectura de JSON, verificación del token y por último los controladores.
// Los servicios se reemplazan por versiones simuladas para no usar la base de datos.
export async function levantarServidorDePrueba(configuracion: {
  controladores: any[];
  servicios: Record<string, unknown>;
  exigirToken?: boolean;
}): Promise<ServidorDePrueba> {
  const contenedor = createContainer({ injectionMode: 'CLASSIC' });
  for (const [nombre, servicio] of Object.entries(configuracion.servicios)) {
    contenedor.register({ [nombre]: asValue(servicio) });
  }

  const aplicacion = express();
  aplicacion.use(scopePerRequest(contenedor));
  aplicacion.use(express.json());
  if (configuracion.exigirToken !== false) {
    aplicacion.use(verificarToken);
  }
  aplicacion.use(controller(configuracion.controladores));

  const servidor = await new Promise<import('node:http').Server>((resolver) => {
    const instancia = aplicacion.listen(0, '127.0.0.1', () => resolver(instancia));
  });
  const { port } = servidor.address() as AddressInfo;

  return {
    direccion: `http://127.0.0.1:${port}`,
    cerrar: () => new Promise((resolver) => servidor.close(() => resolver())),
  };
}

// Hace una petición HTTP con el token del usuario y devuelve estado y cuerpo ya leído.
export async function hacerPeticion(
  direccion: string,
  metodo: 'GET' | 'POST' | 'PATCH' | 'PUT',
  ruta: string,
  opciones: { token?: string; cuerpo?: unknown } = {},
) {
  const encabezados: Record<string, string> = { 'Content-Type': 'application/json' };
  if (opciones.token) {
    encabezados['Authorization'] = `Bearer ${opciones.token}`;
  }
  const respuesta = await fetch(`${direccion}${ruta}`, {
    method: metodo,
    headers: encabezados,
    body: opciones.cuerpo !== undefined ? JSON.stringify(opciones.cuerpo) : undefined,
  });
  const texto = await respuesta.text();
  let cuerpo: any = texto;
  try {
    cuerpo = JSON.parse(texto);
  } catch {
    // La respuesta no era JSON (ej. un texto simple): se deja tal cual.
  }
  return { estado: respuesta.status, cuerpo };
}
