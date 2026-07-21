export interface PermisoEfectivo {
  modulo: string;
  accion: string;
}

const CLAVE_ALMACENAMIENTO = 'permisos';

// modulo/accion los escribe un administrador a mano al crear el permiso (ver
// gestionPermisos), así que la comparación se normaliza (minúsculas, sin espacios
// sobrantes) para no depender de que la mayúscula/minúscula coincida exactamente.
function clave(modulo: string, accion: string): string {
  return `${modulo.trim().toLowerCase()}.${accion.trim().toLowerCase()}`;
}

// Guarda el set de permisos efectivos (rol + excepciones, ya combinados por el backend)
// del usuario logueado. Se carga una sola vez en el login y se guarda en sessionStorage
// junto al token, para no volver a consultar el backend en cada recarga de página.
class PermisosService {
  private permisos: Set<string>;

  constructor() {
    this.permisos = this.leerDeAlmacenamiento();
  }

  private leerDeAlmacenamiento(): Set<string> {
    const guardados = sessionStorage.getItem(CLAVE_ALMACENAMIENTO);
    if (!guardados) {
      return new Set();
    }
    try {
      const lista = JSON.parse(guardados) as PermisoEfectivo[];
      return new Set(lista.map((permiso) => clave(permiso.modulo, permiso.accion)));
    } catch {
      return new Set();
    }
  }

  guardar(permisos: PermisoEfectivo[]) {
    sessionStorage.setItem(CLAVE_ALMACENAMIENTO, JSON.stringify(permisos));
    this.permisos = new Set(permisos.map((permiso) => clave(permiso.modulo, permiso.accion)));
  }

  limpiar() {
    sessionStorage.removeItem(CLAVE_ALMACENAMIENTO);
    this.permisos = new Set();
  }

  puede(modulo: string, accion: string): boolean {
    return this.permisos.has(clave(modulo, accion));
  }

  // Para decidir acceso a la pantalla/menú: no exige "ver" en particular, solo que
  // tenga algún permiso de ese módulo (p. ej. alguien con solo "crear" debe poder
  // entrar a la pantalla aunque no vea el listado).
  puedeModulo(modulo: string): boolean {
    const prefijo = `${modulo.trim().toLowerCase()}.`;
    for (const permiso of this.permisos) {
      if (permiso.startsWith(prefijo)) {
        return true;
      }
    }
    return false;
  }
}

export default new PermisosService();
