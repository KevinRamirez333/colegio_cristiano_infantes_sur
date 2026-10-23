import { flushPromises, mount } from '@vue/test-utils';
import type { Component } from 'vue';
import permisosService, { type PermisoEfectivo } from '@/services/permisos.service';
//Funciones de apoyo reuitlizables para la realizacion de pruebas.
// Deja guardados los permisos del usuario, igual que ocurre en el sistema real al iniciar sesión.
export function iniciarSesionConPermisos(permisos: PermisoEfectivo[]) {
  permisosService.guardar(permisos);
}

// Cierra la sesión y borra los permisos guardados, para que una prueba no afecte a la siguiente.
export function cerrarSesion() {
  permisosService.limpiar();
  sessionStorage.clear();
}

// Hace que el servidor simulado responda con los datos indicados para cada ruta (ej. '/alumnos').
// Las rutas no indicadas responden con una lista vacía.
export function simularRespuestasDelServidor(api: any, respuestasPorRuta: Record<string, unknown>) {
  api.get.mockImplementation(async (ruta: string) => ({ data: respuestasPorRuta[ruta] ?? [] }));
}

// Muestra la pantalla completa y espera a que termine de cargar sus datos.
export async function mostrarPantalla(pantalla: Component) {
  const pantallaMostrada = mount(pantalla, { attachTo: document.body });
  await flushPromises();
  return pantallaMostrada;
}

// Busca un botón de la pantalla por el texto de ayuda (title) que muestra al pasar el mouse.
export function existeBotonConTitulo(pantallaMostrada: ReturnType<typeof mount>, titulo: string): boolean {
  return pantallaMostrada.find(`button[title="${titulo}"]`).exists();
}

// Busca un botón de la pantalla por el texto que tiene escrito. Ignora los botones que están
// dentro de ventanas emergentes (modales), que existen en la página aunque estén ocultas.
export function existeBotonConTexto(pantallaMostrada: ReturnType<typeof mount>, texto: string): boolean {
  return pantallaMostrada.findAll('button').some(
    (boton) => !boton.element.closest('.modal') && boton.text().includes(texto),
  );
}

// Indica si en algún lugar de la pantalla aparece el texto indicado.
export function pantallaContieneTexto(pantallaMostrada: ReturnType<typeof mount>, texto: string): boolean {
  return pantallaMostrada.text().includes(texto);
}
