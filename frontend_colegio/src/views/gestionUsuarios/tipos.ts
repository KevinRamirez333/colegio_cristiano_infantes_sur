/** Forma que expone GET /usuarios. En la BD `estado` es un booleano (tinyint 0/1); el backend lo traduce a 'activo' | 'inactivo'. */
export interface Usuario {
  id_usuario: number;
  nombre_usuario: string;
  email: string;
  nombre: string;
  apellido: string;
  rol: string | null;
  id_rol: number | null;
  estado: 'activo' | 'inactivo';
}

/** Forma que expone GET /roles/selector (ya viene filtrado a roles activos). */
export interface RolDisponible {
  id_rol: number;
  nombre: string;
}

/** Forma que expone GET /empleados/selector (ya viene filtrado a empleados activos). */
export interface EmpleadoDisponible {
  id_empleado: number;
  nombre: string;
  apellido: string;
}

/** Datos que emite el modal de creación (CrearUsuario.vue). */
export interface DatosNuevoUsuario {
  id_empleado: number | null;
  nombre_usuario: string;
  email: string;
  password: string;
  id_rol: number | null;
}

/** Datos que emite el modal de edición (EditarUsuario.vue): nombre de usuario, correo y rol (tres llamadas distintas al backend). */
export interface DatosEdicionUsuario {
  id_usuario: number;
  nombre_usuario: string;
  email: string;
  id_rol: number | null;
  /** Solo se envía (y es obligatorio) cuando el rol cambió. */
  motivo_cambio_rol?: string;
}

/** Datos que emite el modal de restablecer contraseña (RestablecerContraseñaUsuarios.vue). */
export interface DatosRestablecerContrasena {
  id_usuario: number;
  password: string;
  motivo: string;
}

/** Datos que emite el modal de cambio de contraseña propia (CambiarContraseñaUsuario.vue). */
export interface DatosCambiarPassword {
  passwordActual: string;
  passwordNueva: string;
}

/** Forma que expone GET /permisos/selector (catálogo, ya filtrado a activos) y
 *  GET /usuarios/:id/permisos (excepciones, con estado). */
export interface Permiso {
  id_permiso: number;
  codigo: string;
  modulo: string;
  accion: string;
  nombre: string;
  descripcion?: string;
  estado?: 'activo' | 'inactivo';
}

/** Forma que expone GET /usuarios/:id/permisos: excepciones individuales del usuario (activas e inactivas). */
export interface PermisoEspecialUsuario {
  id_permiso: number;
  codigo: string;
  modulo: string;
  accion: string;
  nombre: string;
  descripcion?: string;
  permitido: boolean;
  estado: 'activo' | 'inactivo';
}

/** Datos que emite PermisosEspecialesUsuario.vue al asignar/reactivar una excepción. */
export interface DatosAsignarPermisoEspecial {
  id_usuario: number;
  id_permiso: number;
  permitido: boolean;
  motivo: string;
}

/** Datos que emite PermisosEspecialesUsuario.vue al desactivar una excepción (no la borra, solo cambia su estado). */
export interface DatosDesactivarPermisoEspecial {
  id_usuario: number;
  id_permiso: number;
  motivo: string;
}
