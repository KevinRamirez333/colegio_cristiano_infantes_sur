<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import ModalBase from '@/components/modales/ModalBase.vue';
import { cerrarModal } from '@/utils/modal';
import type { CargoDisponible, FiltrosReporteColaboradores, TipoEmpleadoDisponible } from './tipos';

const props = withDefaults(
  defineProps<{
    cargosCatalogo: CargoDisponible[];
    tiposCatalogo: TipoEmpleadoDisponible[];
    guardando?: boolean;
    error?: string | null;
  }>(),
  {
    guardando: false,
    error: null,
  },
);

const emit = defineEmits<{
  generar: [filtros: FiltrosReporteColaboradores];
}>();

const criterioElegido = ref<'cargo' | 'tipo_empleado'>('cargo');

const cargosOrdenados = computed(() =>
  [...props.cargosCatalogo].sort((a, b) => a.nombre.localeCompare(b.nombre)),
);
const idCargoElegido = ref<number | null>(null);
// Switch "¿Incluir todos los cargos?": encendido trae el listado completo (una tabla
// por cargo con personal asignado); apagado exige elegir un cargo puntual. Mismo
// criterio que "todas las secciones" en Alumnos Inscritos / "todos los grados" en
// Materias Disponibles.
const incluirTodosLosCargos = ref(false);

const tiposOrdenados = computed(() =>
  [...props.tiposCatalogo].sort((a, b) => a.nombre.localeCompare(b.nombre)),
);
const idTipoElegido = ref<number | null>(null);
const incluirTodosLosTipos = ref(false);

watch(criterioElegido, () => {
  idCargoElegido.value = null;
  incluirTodosLosCargos.value = false;
  idTipoElegido.value = null;
  incluirTodosLosTipos.value = false;
});

const errorValidacion = computed(() => {
  if (criterioElegido.value === 'cargo') {
    if (!incluirTodosLosCargos.value && !idCargoElegido.value) return 'Selecciona un cargo';
    return null;
  }
  if (!incluirTodosLosTipos.value && !idTipoElegido.value) return 'Selecciona un tipo de empleado';
  return null;
});

const intentoGuardar = ref(false);
const mensajeError = computed(() => props.error ?? (intentoGuardar.value ? errorValidacion.value : null));

function guardar() {
  intentoGuardar.value = true;
  if (errorValidacion.value) return;

  if (criterioElegido.value === 'cargo') {
    emit('generar', {
      criterio: 'cargo',
      idCargo: incluirTodosLosCargos.value ? null : idCargoElegido.value,
      idTipo: null,
    });
    return;
  }

  emit('generar', {
    criterio: 'tipo_empleado',
    idCargo: null,
    idTipo: incluirTodosLosTipos.value ? null : idTipoElegido.value,
  });
}

function cerrar() {
  cerrarModal('modalReporteColaboradores');
}

function limpiarFormulario() {
  criterioElegido.value = 'cargo';
  idCargoElegido.value = null;
  incluirTodosLosCargos.value = false;
  idTipoElegido.value = null;
  incluirTodosLosTipos.value = false;
  intentoGuardar.value = false;
}

let elementoModal: HTMLElement | null = null;
onMounted(() => {
  elementoModal = document.getElementById('modalReporteColaboradores');
  elementoModal?.addEventListener('show.bs.modal', limpiarFormulario);
});
onUnmounted(() => {
  elementoModal?.removeEventListener('show.bs.modal', limpiarFormulario);
});

defineExpose({ cerrar });
</script>

<template>
  <ModalBase
    id="modalReporteColaboradores"
    icono="bi-file-earmark-pdf"
    titulo="Reporte de Colaboradores"
    texto-guardar="Generar Reporte"
    texto-guardando="Generando…"
    :error="mensajeError"
    :guardando="guardando"
    @guardar="guardar"
  >
    <div class="mb-3">
      <label class="etiqueta-campo form-label">Filtrar por <span class="text-danger">*</span></label>
      <select v-model="criterioElegido" class="form-select">
        <option value="cargo">Cargo</option>
        <option value="tipo_empleado">Tipo de Empleado</option>
      </select>
    </div>

    <template v-if="criterioElegido === 'cargo'">
      <div class="form-check form-switch mb-3">
        <input
          id="switchTodosCargos"
          v-model="incluirTodosLosCargos"
          class="form-check-input"
          type="checkbox"
          role="switch"
        />
        <label class="form-check-label small" for="switchTodosCargos">¿Incluir todos los cargos?</label>
      </div>

      <div v-if="!incluirTodosLosCargos" class="mb-2">
        <label class="etiqueta-campo form-label">Cargo <span class="text-danger">*</span></label>
        <select v-model.number="idCargoElegido" class="form-select">
          <option :value="null" disabled>Selecciona un cargo…</option>
          <option v-for="cargo in cargosOrdenados" :key="cargo.id_cargo" :value="cargo.id_cargo">
            {{ cargo.nombre }}
          </option>
        </select>
      </div>
    </template>

    <template v-else>
      <div class="form-check form-switch mb-3">
        <input
          id="switchTodosTipos"
          v-model="incluirTodosLosTipos"
          class="form-check-input"
          type="checkbox"
          role="switch"
        />
        <label class="form-check-label small" for="switchTodosTipos">¿Incluir todos los tipos de empleado?</label>
      </div>

      <div v-if="!incluirTodosLosTipos" class="mb-2">
        <label class="etiqueta-campo form-label">Tipo de Empleado <span class="text-danger">*</span></label>
        <select v-model.number="idTipoElegido" class="form-select">
          <option :value="null" disabled>Selecciona un tipo…</option>
          <option v-for="tipo in tiposOrdenados" :key="tipo.id_tipo" :value="tipo.id_tipo">
            {{ tipo.nombre }}
          </option>
        </select>
      </div>
    </template>
  </ModalBase>
</template>

<style scoped>
.etiqueta-campo {
  font-size: 0.76rem;
  font-weight: 600;
  color: var(--bs-dark);
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.form-select:focus {
  border-color: var(--bs-primary);
  box-shadow: 0 0 0 0.25rem rgba(var(--bs-primary-rgb), 0.15);
}
</style>
