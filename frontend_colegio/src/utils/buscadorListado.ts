import { computed, ref, watch, type ComputedRef, type Ref } from 'vue';

const LIMITE_SUGERENCIAS = 20;

export function crearBuscadorListado<Tipo, IdTipo extends string | number>(
  opciones: Ref<Tipo[]> | ComputedRef<Tipo[]>,
  obtenerId: (item: Tipo) => IdTipo,
  obtenerTexto: (item: Tipo) => string,
) {
  const textoBuscado = ref('');
  const idElegido = ref<IdTipo | null>(null);

  // Nunca se renderizan más de LIMITE_SUGERENCIAS <option> a la vez: con catálogos
  // grandes, un <datalist> con cientos de opciones se ve distinto (y peor) según el
  // navegador. Sin texto escrito se muestran las primeras N tal cual vienen del
  // catálogo; escribiendo, se filtra por coincidencia y se recortan las primeras N.
  const opcionesFiltradas = computed(() => {
    const texto = textoBuscado.value.trim().toLowerCase();
    const coincidencias = texto
      ? opciones.value.filter((o) => obtenerTexto(o).toLowerCase().includes(texto))
      : opciones.value;
    return coincidencias.slice(0, LIMITE_SUGERENCIAS);
  });

  // La resolución de idElegido busca en el catálogo completo, no en opcionesFiltradas,
  // para que un texto exacto siga resolviendo aunque el ítem haya quedado fuera del
  // recorte visual (por ejemplo, si se pegó el texto completo de un ítem #35).
  watch(textoBuscado, (texto) => {
    const item = opciones.value.find((o) => obtenerTexto(o) === texto);
    idElegido.value = item ? obtenerId(item) : null;
  });

  function limpiar() {
    textoBuscado.value = '';
    idElegido.value = null;
  }

  return { textoBuscado, idElegido, opcionesFiltradas, obtenerTexto, limpiar };
}
