<script setup lang="ts">
import { computed } from 'vue';
import ModalBase from '@/components/modales/ModalBase.vue';
import type { GradoDisponible, GradoDeLibro, DatosAsignarGrado, DatosDesactivarGrado, Libro } from './tipos';
import { cerrarModal } from '@/utils/modal';
import { crearBuscadorListado } from '@/utils/buscadorListado';

const props = withDefaults(
  defineProps<{
    libro: Libro | null;
    catalogo: GradoDisponible[];
    vinculados: GradoDeLibro[];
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
  asignar: [datos: DatosAsignarGrado];
  desactivar: [datos: DatosDesactivarGrado];
}>();

// Solo se puede elegir del catálogo un grado activo que el libro no tenga ya
// vinculado. Si tuvo un vínculo y quedó inactivo, sigue apareciendo aquí:
// volver a elegirlo desde este selector es lo que lo reactiva.
const catalogoDisponible = computed(() =>
  props.catalogo.filter(
    (grado) =>
      grado.estado === 'activo' &&
      !props.vinculados.some((v) => v.id_grado === grado.id_grado && v.estado === 'activo'),
  ),
);

// Un vínculo inactivo ya no aplica (equivale a desvinculado) y no tiene ninguna
// acción posible desde esta tabla, así que se oculta. Para volver a vincularlo
// se reasigna desde "Vincular grado" (ver catalogoDisponible arriba).
const vinculadosActivos = computed(() => props.vinculados.filter((v) => v.estado === 'activo'));

// El nombre del grado es único por nivel educativo, pero no globalmente; para
// este selector alcanza como texto de búsqueda igual que en Cargo.
const {
  textoBuscado: textoGradoBuscado,
  idElegido: idGradoElegido,
  opcionesFiltradas,
  limpiar: limpiarBusquedaGrado,
} = crearBuscadorListado(catalogoDisponible, (g) => g.id_grado, (g) => g.nombre);

function asignar() {
  if (!props.libro || !idGradoElegido.value) {
    return;
  }
  emit('asignar', {
    id_libro: props.libro.id_libro,
    id_grado: idGradoElegido.value,
  });
  limpiarBusquedaGrado();
}

function desactivar(idGrado: number) {
  if (!props.libro) {
    return;
  }
  emit('desactivar', { id_libro: props.libro.id_libro, id_grado: idGrado });
}

function cerrar() {
  cerrarModal('modalGradosDeLibro');
}

defineExpose({ cerrar });
</script>

<template>
  <ModalBase
    id="modalGradosDeLibro"
    icono="bi-mortarboard"
    titulo="Grados del Libro"
    tamano="grande"
    :error="error"
    ocultar-accion-guardar
  >
    <div class="mb-3">
      <label class="etiqueta-campo form-label">Libro</label>
      <p class="form-control-plaintext fw-semibold text-dark mb-0 text-capitalize">{{ libro?.nombre }}</p>
    </div>

    <div v-if="cargando" class="text-center text-secondary py-4">Cargando grados vinculados…</div>
    <template v-else>
      <div class="table-responsive mb-4">
        <table class="table table-sm table-hover align-middle mb-0">
          <thead>
            <tr>
              <th>Grado</th>
              <th class="text-center">Acciones</th>
            </tr>
          </thead>
          <tbody v-if="vinculadosActivos.length === 0">
            <tr>
              <td colspan="2" class="text-center text-secondary py-3">
                Este libro no tiene grados vinculados.
              </td>
            </tr>
          </tbody>
          <tbody v-else>
            <tr v-for="grado in vinculadosActivos" :key="grado.id_grado">
              <td class="fw-semibold text-dark text-capitalize">{{ grado.nombre }}</td>
              <td class="text-center">
                <button
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  title="Desvincular"
                  :disabled="idDesactivando === grado.id_grado"
                  @click="desactivar(grado.id_grado)"
                >
                  <i class="bi bi-slash-circle"></i>
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="agregar-excepcion p-3 rounded-3">
        <h3 class="titulo-seccion mb-2">Vincular grado</h3>
        <div class="row g-2 align-items-end">
          <div class="col-8 col-md-9">
            <label class="etiqueta-campo form-label">Grado</label>
            <input
              v-model="textoGradoBuscado"
              list="listaGradosDisponibles"
              type="text"
              class="form-control"
              placeholder="Escribe para buscar un grado…"
              autocomplete="off"
            />
            <datalist id="listaGradosDisponibles">
              <option v-for="grado in opcionesFiltradas" :key="grado.id_grado" :value="grado.nombre" />
            </datalist>
          </div>
          <div class="col-4 col-md-3 text-md-end">
            <button
              type="button"
              class="btn btn-primary w-100"
              :disabled="!idGradoElegido || guardando"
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
