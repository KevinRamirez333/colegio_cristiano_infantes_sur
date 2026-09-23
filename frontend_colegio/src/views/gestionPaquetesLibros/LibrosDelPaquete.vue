<script setup lang="ts">
import { computed } from 'vue';
import ModalBase from '@/components/modales/ModalBase.vue';
import EvitarAutoCompletado from '@/components/camposInformacion/EvitarAutoCompletado.vue';
import CampoAutocompletado from '@/components/camposInformacion/CampoAutocompletado.vue';
import type { LibroDelGrado, LibroDePaquete, DatosAsignarLibro, DatosDesactivarLibro, Paquete } from './tipos';
import { cerrarModal } from '@/utils/modal';
import { crearBuscadorListado } from '@/utils/buscadorListado';

const props = withDefaults(
  defineProps<{
    paquete: Paquete | null;
    catalogo: LibroDelGrado[];
    vinculados: LibroDePaquete[];
    cargando?: boolean;
    guardando?: boolean;
    idDesactivando?: number | null;
    error?: string | null;
  }>(),
  {
    cargando: false,
    guardando: false,
    idDesactivando: null,
    error: null,
  },
);

const emit = defineEmits<{
  asignar: [datos: DatosAsignarLibro];
  desactivar: [datos: DatosDesactivarLibro];
}>();

// El catálogo que recibe este modal ya viene filtrado por el grado del paquete
// (GET /grados/:id/libros, cargado por GestionPaquete.vue): solo libros que ya están
// asignados a ese grado pueden vincularse al paquete. Acá solo falta filtrar los
// activos y los que el paquete no tenga ya vinculados.
const catalogoDisponible = computed(() =>
  props.catalogo.filter(
    (libro) =>
      libro.estado === 'activo' &&
      !props.vinculados.some((v) => v.id_libro === libro.id_libro && v.estado === 'activo'),
  ),
);

// Un vínculo inactivo ya no aplica (equivale a desvinculado) y no tiene ninguna
// acción posible desde esta tabla, así que se oculta. Para volver a vincularlo
// se reasigna desde "Vincular libro" (ver catalogoDisponible arriba).
const vinculadosActivos = computed(() => props.vinculados.filter((v) => v.estado === 'activo'));

// Mismo cálculo que hace el backend para paquete.monto (suma de los libros activos
// vinculados): se repite aquí solo para mostrarlo en el pie de esta tabla sin
// depender de que paquete.monto llegue recién calculado tras el último cambio.
const totalVinculados = computed(() => vinculadosActivos.value.reduce((suma, l) => suma + Number(l.monto ?? 0), 0));

// El nombre del libro es único en la BD (uq_libro), así que sirve como texto de
// búsqueda sin riesgo de ambigüedad entre dos opciones iguales.
const {
  textoBuscado: textoLibroBuscado,
  idElegido: idLibroElegido,
  opcionesFiltradas,
  obtenerTexto: obtenerTextoLibro,
  limpiar: limpiarBusquedaLibro,
} = crearBuscadorListado(catalogoDisponible, (l) => l.id_libro, (l) => l.nombre);

// Igual que en MateriasDeGrado.vue: al elegir del panel, se copia el texto ya
// resuelto al buscador, que dispara su watcher interno y resuelve idLibroElegido
// por coincidencia exacta de texto (ver crearBuscadorListado).
function seleccionarLibro(libro: LibroDelGrado) {
  textoLibroBuscado.value = obtenerTextoLibro(libro);
}

function asignar() {
  if (!props.paquete || !idLibroElegido.value) {
    return;
  }
  emit('asignar', {
    id_paquete: props.paquete.id_paquete,
    id_libro: idLibroElegido.value,
  });
  limpiarBusquedaLibro();
}

function desactivar(idLibro: number) {
  if (!props.paquete) {
    return;
  }
  emit('desactivar', { id_paquete: props.paquete.id_paquete, id_libro: idLibro });
}

function cerrar() {
  cerrarModal('modalLibrosDePaquete');
}

defineExpose({ cerrar });
</script>

<template>
  <ModalBase
    id="modalLibrosDePaquete"
    icono="bi-journals"
    titulo="Libros del Paquete"
    tamano="grande"
    :error="error"
    ocultar-accion-guardar
  >
    <EvitarAutoCompletado />

    <div class="mb-3">
      <label class="etiqueta-campo form-label">Paquete</label>
      <p class="form-control-plaintext fw-semibold text-dark mb-0">
        {{ paquete?.nombre }} <span class="text-secondary fw-normal text-capitalize">({{ paquete?.grado }})</span>
      </p>
    </div>

    <div v-if="cargando" class="text-center text-secondary py-4">Cargando libros vinculados…</div>
    <template v-else>
      <div class="table-responsive mb-4">
        <table class="table table-sm table-hover align-middle mb-0">
          <thead>
            <tr>
              <th>Libro</th>
              <th class="text-end">Precio</th>
              <th class="text-center">Acciones</th>
            </tr>
          </thead>
          <tbody v-if="vinculadosActivos.length === 0">
            <tr>
              <td colspan="3" class="text-center text-secondary py-3">
                Este paquete no tiene libros vinculados.
              </td>
            </tr>
          </tbody>
          <tbody v-else>
            <tr v-for="libro in vinculadosActivos" :key="libro.id_libro">
              <td class="fw-semibold text-dark text-capitalize">{{ libro.nombre }}</td>
              <td class="text-end">Q{{ Number(libro.monto ?? 0).toFixed(2) }}</td>
              <td class="text-center">
                <button
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  title="Desvincular"
                  :disabled="idDesactivando === libro.id_libro"
                  @click="desactivar(libro.id_libro)"
                >
                  <i class="bi bi-slash-circle"></i>
                </button>
              </td>
            </tr>
          </tbody>
          <tfoot v-if="vinculadosActivos.length > 0">
            <tr>
              <td class="text-end fw-semibold">Total</td>
              <td class="text-end fw-semibold">Q{{ totalVinculados.toFixed(2) }}</td>
              <td></td>
            </tr>
          </tfoot>
        </table>
      </div>

      <div class="agregar-excepcion p-3 rounded-3">
        <h3 class="titulo-seccion mb-2">Vincular libro</h3>
        <p v-if="catalogoDisponible.length === 0 && vinculadosActivos.length === 0" class="form-text mt-0 mb-2">
          Este grado no tiene libros asignados. Ve a Gestión de Libros para vincular alguno antes de armar el paquete.
        </p>
        <div class="row g-2 align-items-end">
          <div class="col-8 col-md-9">
            <label class="etiqueta-campo form-label">Libro</label>
            <CampoAutocompletado
              v-model="textoLibroBuscado"
              :opciones="opcionesFiltradas"
              :obtener-texto="obtenerTextoLibro"
              placeholder="Escribe para buscar un libro…"
              ancho-maximo="100%"
              @seleccionar="seleccionarLibro"
            />
          </div>
          <div class="col-4 col-md-3 text-md-end">
            <button
              type="button"
              class="btn btn-primary w-100"
              :disabled="!idLibroElegido || guardando"
              @click="asignar"
            >
              {{ guardando ? 'Vinculando…' : 'Vincular' }}
            </button>
          </div>
        </div>
      </div>
    </template>
  </ModalBase>
</template>

<style scoped>
/* Header/footer y sus estilos ahora los resuelve ModalBase.vue. .btn-primary y
   .btn-outline-secondary sí siguen aquí: a diferencia de los demás modales, este
   los usa dentro del cuerpo (botones "Vincular" y "Desvincular"), no en el footer. */
.etiqueta-campo {
  font-size: 0.76rem;
  font-weight: 600;
  color: var(--bs-dark);
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.titulo-seccion {
  font-size: 0.8rem;
  font-weight: 700;
  color: var(--bs-dark);
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.agregar-excepcion {
  background: var(--bs-primary-bg-subtle);
  border: 1px solid var(--bs-primary-border-subtle);
}

.btn-primary {
  --bs-btn-bg: var(--bs-primary);
  --bs-btn-border-color: var(--bs-primary);
  --bs-btn-hover-bg: var(--bs-dark);
  --bs-btn-hover-border-color: var(--bs-dark);
}

.btn-outline-secondary {
  --bs-btn-color: var(--bs-dark);
  --bs-btn-hover-bg: var(--bs-dark);
  --bs-btn-hover-border-color: var(--bs-dark);
}

.form-control:focus {
  border-color: var(--bs-primary);
  box-shadow: 0 0 0 0.25rem rgba(var(--bs-primary-rgb), 0.15);
}
</style>
