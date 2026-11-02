// Caché en memoria de lo que se consulta en CADA petición protegida: si la cuenta sigue
// activa (verificarToken) y los permisos efectivos del usuario (requierePermiso). Sin ella,
// cada petición hacía unas 5 consultas idénticas a la base de datos.
//
// Es un módulo con estado propio (no vive en el contenedor de dependencias) porque ese
// contenedor crea servicios nuevos en cada petición y la caché debe sobrevivir entre ellas.
//
// Seguridad: todo cambio hecho desde el sistema que afecte la sesión o los permisos (desactivar
// un usuario, cambiar un rol, tocar un permiso…) llama a invalidarTodo(), así que el efecto es
// inmediato. El vencimiento solo cubre cambios hechos directo en la base de datos (SQL manual).
// Solo funciona para una instancia del servidor: con varias, cada una tendría su propia caché.
// SESION_CACHE_SEGUNDOS=0 la apaga.

interface Entrada<Valor> {
  valor: Valor;
  venceEn: number;
}

class CacheConVencimiento<Valor> {
  private entradas = new Map<number, Entrada<Valor>>();

  obtener(idUsuario: number): Valor | undefined {
    const entrada = this.entradas.get(idUsuario);
    if (!entrada) return undefined;
    if (Date.now() >= entrada.venceEn) {
      this.entradas.delete(idUsuario);
      return undefined;
    }
    return entrada.valor;
  }

  guardar(idUsuario: number, valor: Valor, milisegundos: number): void {
    if (milisegundos <= 0) return;
    this.entradas.set(idUsuario, { valor, venceEn: Date.now() + milisegundos });
  }

  vaciar(): void {
    this.entradas.clear();
  }
}

// Se lee en cada uso (no al cargar el módulo) para que las pruebas puedan cambiarlo.
function milisegundosDeVida(): number {
  const segundos = Number(process.env.SESION_CACHE_SEGUNDOS ?? 60);
  return Number.isFinite(segundos) && segundos > 0 ? segundos * 1000 : 0;
}

const cuentasActivas = new CacheConVencimiento<true>();
const permisosEfectivos = new CacheConVencimiento<{ modulo: string; accion: string }[]>();

export const cacheSesion = {
  cuentaActiva(idUsuario: number): boolean {
    return cuentasActivas.obtener(idUsuario) === true;
  },
  // Solo se guarda "activa": una cuenta inactiva se vuelve a verificar en cada intento.
  recordarCuentaActiva(idUsuario: number): void {
    cuentasActivas.guardar(idUsuario, true, milisegundosDeVida());
  },
  permisos(idUsuario: number) {
    return permisosEfectivos.obtener(idUsuario);
  },
  recordarPermisos(idUsuario: number, permisos: { modulo: string; accion: string }[]): void {
    permisosEfectivos.guardar(idUsuario, permisos, milisegundosDeVida());
  },
  // Se vacía todo (no solo un usuario): cambiar un rol o un permiso afecta a muchos usuarios
  // a la vez y estas operaciones son raras, así que no vale la pena calcular a quién tocan.
  invalidarTodo(): void {
    cuentasActivas.vaciar();
    permisosEfectivos.vaciar();
  },
};
