import { z } from 'zod';

// Cada validación describe cómo debe verse lo que llega en la petición (tipo, largo y
// formato). Solo cubren la forma de los datos: las reglas de negocio (contraseña mínima,
// correo duplicado, etc.) siguen en usuario.service.ts.

// Mismo tope que usa bcrypt (solo lee los primeros 72 bytes); evita contraseñas enormes.
const LONGITUD_MAXIMA_PASSWORD = 128;

const textoObligatorio = (campo: string, maximo: number) =>
  z
    .string({ message: `${campo} debe ser texto` })
    .trim()
    .min(1, `${campo} es requerido`)
    .max(maximo, `${campo} no puede tener más de ${maximo} caracteres`);

const passwordObligatoria = (campo: string) =>
  z
    .string({ message: `${campo} debe ser texto` })
    .min(1, `${campo} es requerida`)
    .max(LONGITUD_MAXIMA_PASSWORD, `${campo} no puede tener más de ${LONGITUD_MAXIMA_PASSWORD} caracteres`);

const idPositivo = (campo: string) =>
  z.number({ message: `${campo} debe ser un número` }).int(`${campo} debe ser entero`).positive(`${campo} no es válido`);

// El motivo es opcional en la forma de la petición; el servicio decide cuándo es obligatorio
// (al desactivar, cambiar de rol, restablecer contraseña o modificar permisos).
const motivoDelCambio = z
  .string({ message: 'El motivo debe ser texto' })
  .trim()
  .max(500, 'El motivo no puede tener más de 500 caracteres')
  .optional();

export const validacionLogin = z.object({
  nombre_usuario: textoObligatorio('El usuario', 50),
  password: passwordObligatoria('La contraseña'),
});

// En el cuerpo, la contraseña de un usuario nuevo llega con el nombre "password_hash"
// (así la envía el frontend), aunque en ese momento todavía es texto sin cifrar.
export const validacionCrearUsuario = z.object({
  nombre_usuario: textoObligatorio('El nombre de usuario', 50),
  password_hash: passwordObligatoria('La contraseña'),
  id_empleado: idPositivo('El empleado'),
  email: textoObligatorio('El correo electrónico', 255),
  id_rol: idPositivo('El rol'),
});

export const validacionActualizarNombreUsuario = z.object({
  nombre: textoObligatorio('El nombre de usuario', 50),
});

export const validacionActualizarEmailUsuario = z.object({
  email: textoObligatorio('El correo electrónico', 255),
});

export const validacionAsignarRolUsuario = z.object({
  id_rol: idPositivo('El rol'),
  motivo: motivoDelCambio,
});

export const validacionActualizarEstado = z.object({
  activo: z.boolean({ message: 'El campo activo debe ser verdadero o falso' }),
  motivo: motivoDelCambio,
});

export const validacionResetearPassword = z.object({
  password: passwordObligatoria('La contraseña'),
  motivo: motivoDelCambio,
});

export const validacionCambiarPassword = z.object({
  PasswordActual: passwordObligatoria('La contraseña actual'),
  nuevaPassword: passwordObligatoria('La nueva contraseña'),
});

export const validacionPermisoEspecial = z.object({
  permitido: z.boolean({ message: 'El campo permitido debe ser verdadero o falso' }),
  motivo: motivoDelCambio,
});

// Para acciones sin otro dato en el cuerpo que el motivo (ej. quitar una excepción).
export const validacionSoloMotivo = z.object({
  motivo: motivoDelCambio,
});

// Los ":id" de la ruta llegan como texto; deben ser enteros positivos.
export const validacionParametrosUsuario = z.object({
  id: z.coerce.number().int().positive(),
  idPermiso: z.coerce.number().int().positive().optional(),
});
