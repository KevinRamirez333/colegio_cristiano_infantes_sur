<script setup lang="ts" generic="Tipo">
import { computed } from 'vue';

// generic="Tipo" hace que este componente sea "genérico": Tipo es la forma del
// item de la lista (Cargo, Rol, Empleado...), pero ESTE archivo no sabe cuál.
// Quien lo usa no escribe nada especial: al hacer `:items="cargosFiltrados"`
// (que es Cargo[]), Vue/TS deduce Tipo = Cargo automáticamente, y por eso el
// slot #fila abajo entrega `item` ya tipado como Cargo, con autocompletado
// incluido. "Tipo" es solo un nombre que yo elijo (podría llamarse de cualquier
// forma), no es una palabra reservada de Vue ni de TypeScript.
const props = defineProps<{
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
  // (ej. entregas de documentos, con estado pendiente/entregado/incompleto) reutilizan
  // estos mismos contadores con otro significado; estas etiquetas permiten que el pie
  // de tabla lo refleje sin tocar el resto del componente.
  etiquetaActivos?: string;
  etiquetaInactivos?: string;
}>();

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
          <template v-for="(item, indice) in items" :key="indice">
            <slot name="fila" :item="item" />
          </template>
        </tbody>
      </table>
    </div>
    <div class="card-footer d-flex justify-content-between align-items-center">
      <span class="small text-secondary">
        {{ items.length }} de {{ totalSinFiltrar }} {{ nombreEntidadPlural }} · {{ etiquetaActivos }}:
        {{ totalActivos }} · {{ etiquetaInactivos }}: {{ totalInactivos }}
      </span>
      <nav :aria-label="`Paginación de ${nombreEntidadPlural}`">
        <ul class="pagination pagination-sm mb-0">
          <li class="page-item"><a class="page-link" href="#">‹</a></li>
          <li class="page-item active"><a class="page-link" href="#">1</a></li>
          <li class="page-item"><a class="page-link" href="#">›</a></li>
        </ul>
      </nav>
    </div>
  </div>
</template>
