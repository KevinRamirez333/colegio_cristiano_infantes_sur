<script setup lang="ts" generic="Tipo">
import { computed, ref, watch } from 'vue';

// generic="Tipo" hace que este componente sea "genérico": Tipo es la forma del
// item de la lista (Cargo, Rol, Empleado...), pero ESTE archivo no sabe cuál.
// Quien lo usa no escribe nada especial: al hacer `:items="cargosFiltrados"`
// (que es Cargo[]), Vue/TS deduce Tipo = Cargo automáticamente, y por eso el
// slot #fila abajo entrega `item` ya tipado como Cargo, con autocompletado
// incluido. "Tipo" es solo un nombre que yo elijo (podría llamarse de cualquier
// forma), no es una palabra reservada de Vue ni de TypeScript.
const props = withDefaults(
  defineProps<{
    items: Tipo[];
    cargando: boolean;
    // Cuántas columnas tiene la tabla que arma quien usa este componente (lo define
    // el <thead> del slot #encabezado). Hace falta a mano porque cuando se muestra
    // "Cargando…" o "no hay resultados", esa fila es una sola celda que debe abarcar
    // todas las columnas para verse centrada (el atributo HTML para eso es colspan).
    cantidadColumnas: number;
    // Nombre en plural y minúsculas de la entidad (ej. 'cargos', 'tipos de empleado').
    // De ahí se arman el mensaje de "cargando", el de "vacío" y el resumen del pie.
    nombreEntidadPlural: string;
    totalSinFiltrar: number;
    totalActivos: number;
    totalInactivos: number;
    // La mayoría de catálogos son binarios (activo/inactivo), pero algunos listados
    // (ej. recepciones de documentos, con estado pendiente/entregado/incompleto) reutilizan
    // estos mismos contadores con otro significado; estas etiquetas permiten que el pie
    // de tabla lo refleje sin tocar el resto del componente.
    etiquetaActivos?: string;
    etiquetaInactivos?: string;
    // `items` ya debe venir filtrado por quien usa el componente (la búsqueda
    // se aplica sobre TODOS los registros, no solo la página visible); esto solo
    // decide cuántas filas de ese resultado se muestran por página.
    itemsPorPagina?: number;
  }>(),
  { itemsPorPagina: 10 },
);

const etiquetaActivos = props.etiquetaActivos ?? 'Activos';
const etiquetaInactivos = props.etiquetaInactivos ?? 'Inactivos';

// defineSlots tipa los slots: #encabezado no recibe datos (solo contenido fijo,
// el <tr><th>...</th></tr> de cada pantalla); #fila SÍ recibe datos (scoped slot):
// por cada vuelta del v-for interno, le pasa el `item` de esa fila a quien usa
// el componente, para que decida cómo pintar sus <td>.
defineSlots<{
  encabezado(): unknown;
  fila(datos: { item: Tipo }): unknown;
}>();

const vacio = computed(() => props.items.length === 0);
const mensajeCargando = computed(() => `Cargando ${props.nombreEntidadPlural}…`);
const mensajeVacio = computed(() => `No se encontraron ${props.nombreEntidadPlural}.`);

const paginaActual = ref(1);

const totalPaginas = computed(() => Math.max(1, Math.ceil(props.items.length / props.itemsPorPagina)));

const itemsPaginados = computed(() => {
  const inicio = (paginaActual.value - 1) * props.itemsPorPagina;
  return props.items.slice(inicio, inicio + props.itemsPorPagina);
});

// Si cambia la cantidad de resultados (nueva búsqueda, filtro de estado,
// alta/baja de un registro) volvemos a la página 1: quedarse en, por ejemplo,
// la página 3 de una búsqueda que ya solo tiene 1 página no tiene sentido.
watch(
  () => props.items.length,
  () => {
    paginaActual.value = 1;
  },
);

function irAPagina(pagina: number) {
  if (pagina < 1 || pagina > totalPaginas.value) return;
  paginaActual.value = pagina;
}

// Ventana de páginas alrededor de la actual (siempre primera y última visibles,
// con '…' de relleno) para no listar 40 números si hay muchas páginas.
const paginasVisibles = computed<(number | '...')[]>(() => {
  const total = totalPaginas.value;
  const actual = paginaActual.value;
  const delta = 2;
  const paginas: (number | '...')[] = [];

  for (let i = 1; i <= total; i++) {
    if (i === 1 || i === total || (i >= actual - delta && i <= actual + delta)) {
      paginas.push(i);
    } else if (paginas[paginas.length - 1] !== '...') {
      paginas.push('...');
    }
  }

  return paginas;
});
</script>

<template>
  <div class="card shadow-sm overflow-hidden">
    <div class="table-responsive">
      <table class="table table-hover align-middle mb-0">
        <thead>
          <slot name="encabezado" />
        </thead>
        <tbody v-if="cargando">
          <tr>
            <td :colspan="cantidadColumnas" class="text-center text-secondary py-4">{{ mensajeCargando }}</td>
          </tr>
        </tbody>
        <tbody v-else-if="vacio">
          <tr>
            <td :colspan="cantidadColumnas" class="text-center text-secondary py-4">{{ mensajeVacio }}</td>
          </tr>
        </tbody>
        <!-- El :key va en el <template>, no directo en el <slot>: si se pone ahí,
             vue-tsc lo confunde con una prop más del slot (falla el tipado con
             el genérico Tipo) en vez de tratarlo como la key especial de Vue. -->
        <tbody v-else>
          <template v-for="(item, indice) in itemsPaginados" :key="indice">
            <slot name="fila" :item="item" />
          </template>
        </tbody>
      </table>
    </div>
    <div class="card-footer d-flex flex-wrap justify-content-between align-items-center gap-2">
      <span class="small text-secondary">
        {{ items.length }} de {{ totalSinFiltrar }} {{ nombreEntidadPlural }} · {{ etiquetaActivos }}:
        {{ totalActivos }} · {{ etiquetaInactivos }}: {{ totalInactivos }}
      </span>
      <nav v-if="totalPaginas > 1" :aria-label="`Paginación de ${nombreEntidadPlural}`">
        <ul class="pagination pagination-sm mb-0">
          <li class="page-item" :class="{ disabled: paginaActual === 1 }">
            <a class="page-link" href="#" @click.prevent="irAPagina(paginaActual - 1)">‹</a>
          </li>
          <li
            v-for="(pagina, indice) in paginasVisibles"
            :key="`${pagina}-${indice}`"
            class="page-item"
            :class="{ active: pagina === paginaActual, disabled: pagina === '...' }"
          >
            <a
              v-if="pagina !== '...'"
              class="page-link"
              href="#"
              @click.prevent="irAPagina(pagina as number)"
            >{{ pagina }}</a>
            <span v-else class="page-link">…</span>
          </li>
          <li class="page-item" :class="{ disabled: paginaActual === totalPaginas }">
            <a class="page-link" href="#" @click.prevent="irAPagina(paginaActual + 1)">›</a>
          </li>
        </ul>
      </nav>
    </div>
  </div>
</template>
