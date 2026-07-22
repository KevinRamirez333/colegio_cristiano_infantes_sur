import { Modal } from 'bootstrap';

// Ids de modales cuya animación de cierre (hide) todavía no ha terminado.
// Mientras un modal está en esta lista, Bootstrap ignora cualquier show()
// (ver modal.js: _isTransitioning), así que abrirModal() debe esperar a que
// se dispare 'hidden.bs.modal' antes de reabrirlo; si no, el backdrop anterior
// queda visible pero el modal nunca reaparece.
const idsEnCierre = new Set<string>();

/**
 * Cierra un modal de Bootstrap por su id. Como respaldo, si tras la transición
 * de cierre no queda ningún modal abierto pero la sombra (.modal-backdrop) o el
 * bloqueo de scroll del body siguen presentes, los retira a mano.
 */
export function cerrarModal(idModal: string) {
  const elemento = document.getElementById(idModal);
  if (!elemento) return;

  const instancia = Modal.getInstance(elemento);
  if (!instancia) return;

  idsEnCierre.add(idModal);
  elemento.addEventListener(
    'hidden.bs.modal',
    () => {
      idsEnCierre.delete(idModal);
    },
    { once: true },
  );

  instancia.hide();

  setTimeout(() => {
    const hayModalAbierto = document.querySelector('.modal.show');
    if (!hayModalAbierto) {
      document.querySelectorAll('.modal-backdrop').forEach((sombra) => sombra.remove());
      document.body.classList.remove('modal-open');
      document.body.style.removeProperty('overflow');
      document.body.style.removeProperty('padding-right');
    }
  }, 350);
}

/**
 * Abre un modal de Bootstrap por su id. Si el modal todavía está terminando
 * su animación de cierre, espera a que finalice antes de mostrarlo de nuevo
 * (evita el bug de "la pantalla se oscurece un poco y el modal no aparece").
 */
export function abrirModal(idModal: string) {
  const elemento = document.getElementById(idModal);
  if (!elemento) return;

  const instancia = Modal.getOrCreateInstance(elemento);

  if (idsEnCierre.has(idModal)) {
    elemento.addEventListener('hidden.bs.modal', () => instancia.show(), { once: true });
    return;
  }

  instancia.show();
}
