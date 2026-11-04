import permisosService from '@/services/permisos.service';
import { permisoModuloPorClave, rutaPorClave, seccionesMenu } from '@/config/menu';

// Dashboard y Ciclo Escolar van sueltos arriba del acordeón en el menú; el resto sigue
// el orden de las secciones (módulos) y de sus opciones (procesos).
const clavesEnOrden = [
  'dashboard',
  'ciclo-escolar',
  ...seccionesMenu.flatMap((seccion) =>
    seccion.enlaces.flatMap((enlace) => enlace.subenlaces?.map((sub) => sub.clave) ?? [enlace.clave]),
  ),
];

// Nombre de la primera ruta a la que el usuario puede entrar, o null si no tiene ninguna.
// Aquí "módulo" del permiso es en realidad el proceso (la opción del menú).
export function primeraRutaPermitida(): string | null {
  const clave = clavesEnOrden.find(
    (c) => rutaPorClave[c] && permisosService.puedeModulo(permisoModuloPorClave[c] ?? c),
  );
  return clave ? (rutaPorClave[clave] ?? null) : null;
}
