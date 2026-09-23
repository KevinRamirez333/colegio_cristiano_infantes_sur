<script setup lang="ts">
import { computed } from 'vue';
import ModalBase from '@/components/modales/ModalBase.vue';
import EvitarAutoCompletado from '@/components/camposInformacion/EvitarAutoCompletado.vue';
import CampoAutocompletado from '@/components/camposInformacion/CampoAutocompletado.vue';
import type { MateriaDisponible, MateriaDeGrado, DatosAsignarMateria, DatosDesactivarMateria, Grado } from './tipos';
import { cerrarModal } from '@/utils/modal';
import { crearBuscadorListado } from '@/utils/buscadorListado';
import { capitalizarTexto } from '@/utils/capitalizarTexto';

const props = withDefaults(
  defineProps<{
    grado: Grado | null;
    catalogo: MateriaDisponible[];
    vinculados: MateriaDeGrado[];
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
  asignar: [datos: DatosAsignarMateria];
  desactivar: [datos: DatosDesactivarMateria];
}>();

// Solo se puede elegir del catálogo una materia activa que el grado no tenga ya
// vinculada. Si tuvo un vínculo y quedó inactivo, sigue apareciendo acá: volver
// a elegirla desde este selector es lo que lo reactiva.
const catalogoDisponible = computed(() =>
  props.catalogo.filter(
    (materia) =>
      materia.estado === 'activo' &&
      !props.vinculados.some((v) => v.id_materia === materia.id_materia && v.estado === 'activo'),
  ),
);

// Un vínculo inactivo ya no aplica (equivale a desvinculado) y no tiene ninguna
// acción posible desde esta tabla, así que se oculta. Para volver a vincularlo
// se reasigna desde "Vincular materia" (ver catalogoDisponible arriba).
const vinculadosActivos = computed(() => props.vinculados.filter((v) => v.estado === 'activo'));

// El nombre de la materia es único globalmente (uq_materia), así que sirve como
// texto de búsqueda sin riesgo de ambigüedad entre dos opciones iguales.
const {
  textoBuscado: textoMateriaBuscado,
  idElegido: idMateriaElegido,
  opcionesFiltradas,
  obtenerTexto: obtenerTextoMateria,
  limpiar: limpiarBusquedaMateria,
} = crearBuscadorListado(catalogoDisponible, (m) => m.id_materia, (m) => capitalizarTexto(m.nombre));

// Igual que en GestionCalificacion.vue: al elegir del panel, se copia el texto ya
// resuelto (capitalizado) al buscador, que dispara su watcher interno y resuelve
// idMateriaElegido por coincidencia exacta de texto (ver crearBuscadorListado).
function seleccionarMateria(materia: MateriaDisponible) {
  textoMateriaBuscado.value = obtenerTextoMateria(materia);
}

function asignar() {
  if (!props.grado || !idMateriaElegido.value) {
    return;
  }
  emit('asignar', {
    id_grado: props.grado.id_grado,
    id_materia: idMateriaElegido.value,
  });
  limpiarBusquedaMateria();
}

function desactivar(idMateria: number) {
  if (!props.grado) {
    return;
  }
  emit('desactivar', { id_grado: props.grado.id_grado, id_materia: idMateria });
}

function cerrar() {
  cerrarModal('modalMateriasDeGrado');
}

defineExpose({ cerrar });
</script>

<template>
  <ModalBase
    id="modalMateriasDeGrado"
    icono="bi-journal-bookmark"
    titulo="Materias del Grado"
    tamano="grande"
    :error="error"
    ocultar-accion-guardar
  >
    <EvitarAutoCompletado />

    <div class="mb-3">
      <label class="etiqueta-campo form-label">Grado</label>
      <p class="form-control-plaintext fw-semibold text-dark mb-0 text-capitalize">
        {{ grado?.nombre }} <span class="text-secondary fw-normal">({{ grado?.nivel }})</span>
      </p>
    </div>

    <div v-if="cargando" class="text-center text-secondary py-4">Cargando materias vinculadas…</div>
    <template v-else>
      <div class="table-responsive mb-4">
        <table class="table table-sm table-hover align-middle mb-0">
          <thead>
            <tr>
              <th>Materia</th>
              <th class="text-center">Acciones</th>
            </tr>
          </thead>
          <tbody v-if="vinculadosActivos.length === 0">
            <tr>
              <td colspan="2" class="text-center text-secondary py-3">
                Este grado no tiene materias vinculadas.
              </td>
            </tr>
          </tbody>
          <tbody v-else>
            <tr v-for="materia in vinculadosActivos" :key="materia.id_materia">
              <td class="fw-semibold text-dark text-capitalize">{{ materia.nombre }}</td>
              <td class="text-center">
                <button
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  title="Desvincular"
                  :disabled="idDesactivando === materia.id_materia"
                  @click="desactivar(materia.id_materia)"
                >
                  <i class="bi bi-slash-circle"></i>
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="agregar-excepcion p-3 rounded-3">
        <h3 class="titulo-seccion mb-2">Vincular materia</h3>
        <div class="row g-2 align-items-end">
          <div class="col-8 col-md-9">
            <label class="etiqueta-campo form-label">Materia</label>
            <CampoAutocompletado
              v-model="textoMateriaBuscado"
              :opciones="opcionesFiltradas"
              :obtener-texto="obtenerTextoMateria"
              placeholder="Escribe para buscar una materia…"
              ancho-maximo="100%"
              @seleccionar="seleccionarMateria"
            />
          </div>
          <div class="col-4 col-md-3 text-md-end">
            <button
              type="button"
              class="btn btn-primary w-100"
              :disabled="!idMateriaElegido || guardando"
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
