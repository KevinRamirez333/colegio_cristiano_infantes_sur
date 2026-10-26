<script setup lang="ts" generic="Tipo">
import { computed } from 'vue';

// Hermano de TablaListado.vue para listados que paginan EN EL SERVIDOR (ej. la bitácora,
// que puede tener cientos de miles de filas y no se puede cargar completa en el navegador).
// Diferencias con TablaListado:
//   - `items` ya es SOLO la página actual (quien lo usa pide cada página al backend).
//   - la página actual y el total vienen de fuera; este componente no corta nada: solo
//     avisa con el evento `cambiar-pagina` cuando la persona elige otra página.
//   - el pie muestra "Mostrando X–Y de TOTAL" en vez de los contadores activos/inactivos.
// El tipado genérico (Tipo) funciona igual que en TablaListado.vue.
const props = defineProps<{
  items: Tipo[];
  cargando: boolean;
  // Columnas del <thead> del slot #encabezado: las filas de "cargando"/"vacío" usan un
  // solo <td> con colspan para quedar centradas.
  cantidadColumnas: number;
  // Plural en minúsculas (ej. 'registros'): arma los mensajes de cargando, vacío y el pie.
  nombreEntidadPlural: string;
  // Total de registros que cumplen los filtros (todas las páginas, no solo la visible).
  total: number;
  paginaActual: number;
  porPagina: number;
}>();

const emit = defineEmits<{
  'cambiar-pagina': [pagina: number];
}>();

defineSlots<{
  encabezado(): unknown;
  fila(datos: { item: Tipo }): unknown;
}>();

const vacio = computed(() => props.items.length === 0);
const mensajeCargando = computed(() => `Cargando ${props.nombreEntidadPlural}…`);
const mensajeVacio = computed(() => `No se encontraron ${props.nombreEntidadPlural}.`);

const totalPaginas = computed(() => Math.max(1, Math.ceil(props.total / props.porPagina)));
const primerRegistro = computed(() => (props.total === 0 ? 0 : (props.paginaActual - 1) * props.porPagina + 1));
const ultimoRegistro = computed(() => Math.min(props.paginaActual * props.porPagina, props.total));

function irAPagina(pagina: number) {
  if (pagina < 1 || pagina > totalPaginas.value || pagina === props.paginaActual) return;
  emit('cambiar-pagina', pagina);
}

// Ventana de páginas alrededor de la actual (siempre primera y última visibles, con '…'
// de relleno), igual que en TablaListado.vue.
const paginasVisibles = computed<(number | '...')[]>(() => {
  const total = totalPaginas.value;
  const actual = props.paginaActual;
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
        <!-- El :key va en el <template>, no directo en el <slot>: mismo motivo que en
             TablaListado.vue (vue-tsc lo confunde con una prop del slot genérico). -->
        <tbody v-else>
          <template v-for="(item, indice) in items" :key="indice">
            <slot name="fila" :item="item" />
          </template>
        </tbody>
      </table>
    </div>
    <div class="card-footer d-flex flex-wrap justify-content-between align-items-center gap-2">
      <span class="small text-secondary">
        Mostrando {{ primerRegistro }}–{{ ultimoRegistro }} de {{ total }} {{ nombreEntidadPlural }}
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
