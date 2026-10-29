<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import ModalBase from '@/components/modales/ModalBase.vue';
import type { Alumno, DatosDesvincularEncargado, DatosVincularEncargado, EncargadoDeAlumno, EncargadoDisponible } from './tipos';
import { cerrarModal } from '@/utils/modal';
import { crearBuscadorListado } from '@/utils/buscadorListado';
import CampoAutocompletado from '@/components/camposInformacion/CampoAutocompletado.vue';

const props = withDefaults(
  defineProps<{
    alumno: Alumno | null;
    catalogo: EncargadoDisponible[];
    vinculados: EncargadoDeAlumno[];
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
  vincular: [datos: DatosVincularEncargado];
  desvincular: [datos: DatosDesvincularEncargado];
}>();

// El nombre completo de un encargado NO es único (a diferencia de un cargo), así que el texto de
// cada opción del listado agrega el id entre paréntesis solo para desambiguar en el buscador.
function textoOpcion(encargado: EncargadoDisponible | EncargadoDeAlumno) {
  return `${encargado.nombre} ${encargado.apellido} (#${encargado.id_encargado})`;
}

// El catálogo ya viene filtrado a encargados activos (GET /encargados/selector). Solo se
// excluye uno que el alumno ya tenga vinculado. Si tuvo un vínculo y quedó inactivo, sigue
// apareciendo aquí: volver a elegirlo es lo que lo reactiva.
const catalogoDisponible = computed(() =>
  props.catalogo.filter(
    (encargado) => !props.vinculados.some((v) => v.id_encargado === encargado.id_encargado && v.estado === 'activo'),
  ),
);

const vinculadosActivos = computed(() => props.vinculados.filter((v) => v.estado === 'activo'));

const {
  textoBuscado: textoEncargadoBuscado,
  idElegido: idEncargadoElegido,
  opcionesFiltradas,
  limpiar: limpiarBusquedaEncargado,
} = crearBuscadorListado(catalogoDisponible, (e) => e.id_encargado, textoOpcion);

function vincular() {
  if (!props.alumno || !idEncargadoElegido.value) {
    return;
  }
  emit('vincular', {
    id_alumno: props.alumno.id_alumno,
    id_encargado: idEncargadoElegido.value,
  });
  limpiarBusquedaEncargado();
}

// Desvincular exige un motivo que queda en la bitácora. Como este ya es un modal, el motivo se
// pide en un panel dentro del mismo (no se abre otro modal encima).
const encargadoPorDesvincular = ref<EncargadoDeAlumno | null>(null);
const motivoDesvinculacion = ref('');

function pedirMotivoDesvinculacion(encargado: EncargadoDeAlumno) {
  motivoDesvinculacion.value = '';
  encargadoPorDesvincular.value = encargado;
}

function cancelarDesvinculacion() {
  encargadoPorDesvincular.value = null;
  motivoDesvinculacion.value = '';
}

function confirmarDesvinculacion() {
  if (!props.alumno || !encargadoPorDesvincular.value || !motivoDesvinculacion.value.trim()) {
    return;
  }
  emit('desvincular', {
    id_alumno: props.alumno.id_alumno,
    id_encargado: encargadoPorDesvincular.value.id_encargado,
    motivo: motivoDesvinculacion.value.trim(),
  });
}

// Lo llama quien usa el modal cuando el backend aceptó la desvinculación.
function terminarDesvinculacion() {
  cancelarDesvinculacion();
}

// Al abrir el modal con otro alumno no debe quedar un panel de motivo pendiente del anterior.
watch(() => props.alumno, cancelarDesvinculacion);

function cerrar() {
  cerrarModal('modalEncargadosDeAlumno');
}

defineExpose({ cerrar, terminarDesvinculacion });
</script>

<template>
  <ModalBase
    id="modalEncargadosDeAlumno"
    icono="bi-people"
    titulo="Encargados del Alumno"
    tamano="grande"
    :error="error"
    ocultar-accion-guardar
  >
    <div class="mb-3">
      <label class="etiqueta-campo form-label">Alumno</label>
      <p class="form-control-plaintext fw-semibold text-dark mb-0">{{ alumno?.nombre }} {{ alumno?.apellido }}</p>
    </div>

    <label class="etiqueta-campo form-label">Encargados</label>

    <div v-if="cargando" class="text-center text-secondary py-4">Cargando encargados vinculados…</div>
    <template v-else>
      <div class="table-responsive mb-4">
        <table class="table table-sm table-hover align-middle mb-0">
          <thead>
            <tr>
              <th>Nombre</th>
              <th>Apellido</th>
              <th>Teléfono</th>
              <th class="text-center">Acciones</th>
            </tr>
          </thead>
          <tbody v-if="vinculadosActivos.length === 0">
            <tr>
              <td colspan="4" class="text-center text-secondary py-3">
                Este alumno no tiene encargados vinculados.
              </td>
            </tr>
          </tbody>
          <tbody v-else>
            <tr v-for="encargado in vinculadosActivos" :key="encargado.id_encargado">
              <td class="fw-semibold text-dark">{{ encargado.nombre }}</td>
              <td>{{ encargado.apellido }}</td>
              <td>{{ encargado.telefono || '—' }}</td>
              <td class="text-center">
                <button
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  title="Desvincular"
                  :disabled="idDesactivando === encargado.id_encargado"
                  @click="pedirMotivoDesvinculacion(encargado)"
                >
                  <i class="bi bi-slash-circle"></i>
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div v-if="encargadoPorDesvincular" class="agregar-excepcion p-3 rounded-3 mb-4">
        <h3 class="titulo-seccion mb-2">
          Desvincular a {{ encargadoPorDesvincular.nombre }} {{ encargadoPorDesvincular.apellido }}
        </h3>
        <label class="etiqueta-campo form-label">Motivo de la desvinculación <span class="text-danger">*</span></label>
        <textarea
          v-model="motivoDesvinculacion"
          class="form-control"
          rows="2"
          maxlength="500"
          placeholder="Ej. el encargado ya no tiene la custodia del estudiante"
          autocomplete="off"
        ></textarea>
        <div class="form-text mb-2">Queda registro de este motivo y de quién desvinculó al encargado.</div>
        <div class="d-flex justify-content-end gap-2">
          <button type="button" class="btn btn-sm btn-outline-secondary" @click="cancelarDesvinculacion">
            Cancelar
          </button>
          <button
            type="button"
            class="btn btn-sm btn-primary"
            :disabled="!motivoDesvinculacion.trim() || idDesactivando === encargadoPorDesvincular.id_encargado"
            @click="confirmarDesvinculacion"
          >
            {{ idDesactivando === encargadoPorDesvincular.id_encargado ? 'Desvinculando…' : 'Desvincular' }}
          </button>
        </div>
      </div>

      <div class="agregar-excepcion p-3 rounded-3">
        <h3 class="titulo-seccion mb-2">Vincular encargado</h3>
        <div class="row g-2 align-items-end">
          <div class="col-8 col-md-9">
            <label class="etiqueta-campo form-label">Encargado</label>
            <CampoAutocompletado
              v-model="textoEncargadoBuscado"
              :opciones="opcionesFiltradas"
              :obtener-texto="textoOpcion"
              placeholder="Escribe para buscar un encargado…"
              @seleccionar="textoEncargadoBuscado = textoOpcion($event)"
            />
            <div v-if="textoEncargadoBuscado && !idEncargadoElegido" class="form-text">
              ¿No encuentras al encargado? Créalo primero en Gestión de Padres o Encargados.
            </div>
          </div>
          <div class="col-4 col-md-3 text-md-end">
            <button
              type="button"
              class="btn btn-primary w-100"
              :disabled="!idEncargadoElegido || guardando"
              @click="vincular"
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
