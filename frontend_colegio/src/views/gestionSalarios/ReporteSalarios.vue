<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import ModalBase from '@/components/modales/ModalBase.vue';
import { cerrarModal } from '@/utils/modal';
import { NOMBRES_MESES } from '@/utils/meses';
import type { CicloOpcionReporte, FiltrosReporteSalarios, Planilla } from './tipos';

const props = withDefaults(
  defineProps<{
    ciclos: CicloOpcionReporte[];
    planillas: Planilla[];
    guardando?: boolean;
    error?: string | null;
  }>(),
  {
    guardando: false,
    error: null,
  },
);

const emit = defineEmits<{
  generar: [filtros: FiltrosReporteSalarios];
}>();

const idCicloElegido = ref<number | null>(null);
const mesesSeleccionados = ref<Set<number>>(new Set());
const intentoGuardar = ref(false);

// Meses (1-12) que ya tienen planilla generada (activa) para el ciclo elegido:
// solo esos se pueden incluir en el reporte, el resto queda deshabilitado.
const mesesDisponibles = computed(() => {
  const disponibles = new Set<number>();
  for (const planilla of props.planillas) {
    if (planilla.id_ciclo === idCicloElegido.value && planilla.estado === 'activo') {
      disponibles.add(planilla.mes);
    }
  }
  return disponibles;
});

// Si cambia el ciclo, los meses ya elegidos pueden dejar de ser válidos (otro
// ciclo tiene sus propias planillas generadas): se limpia la selección.
watch(idCicloElegido, () => {
  mesesSeleccionados.value = new Set();
});

function alternarMes(mes: number) {
  if (!mesesDisponibles.value.has(mes)) return;
  const nuevoSet = new Set(mesesSeleccionados.value);
  if (nuevoSet.has(mes)) {
    nuevoSet.delete(mes);
  } else {
    nuevoSet.add(mes);
  }
  mesesSeleccionados.value = nuevoSet;
}

const errorValidacion = computed(() => {
  if (!idCicloElegido.value) return 'Selecciona un ciclo escolar';
  if (mesesSeleccionados.value.size === 0) return 'Selecciona al menos un mes con planilla generada';
  return null;
});

const mensajeError = computed(
  () => props.error ?? (intentoGuardar.value ? errorValidacion.value : null),
);

function guardar() {
  intentoGuardar.value = true;
  if (errorValidacion.value) return;

  emit('generar', {
    idCiclo: idCicloElegido.value as number,
    meses: Array.from(mesesSeleccionados.value).sort((a, b) => a - b),
  });
}

function cerrar() {
  cerrarModal('modalReporteSalarios');
}

// Al abrir el modal se limpia el formulario y se preselecciona el ciclo activo
// (si existe), pero el select queda editable para poder elegir un ciclo cerrado
// y así consultar el reporte de un ciclo anterior.
function limpiarFormulario() {
  idCicloElegido.value = props.ciclos.find((c) => c.estado === 'activo')?.id_ciclo ?? null;
  mesesSeleccionados.value = new Set();
  intentoGuardar.value = false;
}

let elementoModal: HTMLElement | null = null;
onMounted(() => {
  elementoModal = document.getElementById('modalReporteSalarios');
  elementoModal?.addEventListener('show.bs.modal', limpiarFormulario);
});
onUnmounted(() => {
  elementoModal?.removeEventListener('show.bs.modal', limpiarFormulario);
});

defineExpose({ cerrar });
</script>

<template>
  <ModalBase
    id="modalReporteSalarios"
    icono="bi-file-earmark-pdf"
    titulo="Reporte de Salarios por Periodo"
    texto-guardar="Generar Reporte"
    texto-guardando="Generando…"
    :error="mensajeError"
    :guardando="guardando"
    @guardar="guardar"
  >
    <div class="mb-3">
      <label class="etiqueta-campo form-label">Ciclo Escolar <span class="text-danger">*</span></label>
      <select v-model.number="idCicloElegido" class="form-select">
        <option :value="null" disabled>Selecciona un ciclo…</option>
        <option v-for="ciclo in ciclos" :key="ciclo.id_ciclo" :value="ciclo.id_ciclo">
          {{ ciclo.anio }}<template v-if="ciclo.estado === 'cerrado'"> (Cerrado)</template>
        </option>
      </select>
    </div>

    <div class="mb-2">
      <label class="etiqueta-campo form-label">Meses a incluir <span class="text-danger">*</span></label>
      <p class="text-secondary small mb-2">
        Solo se pueden incluir meses que ya tengan una planilla generada.
      </p>
      <div class="row g-2">
        <div v-for="(nombreMes, indice) in NOMBRES_MESES" :key="indice" class="col-4 col-md-3">
          <button
            type="button"
            class="btn btn-mes w-100"
            :class="{
              'btn-mes-seleccionado': mesesSeleccionados.has(indice + 1),
              'btn-mes-no-generada': !mesesDisponibles.has(indice + 1),
            }"
            :disabled="!mesesDisponibles.has(indice + 1)"
            @click="alternarMes(indice + 1)"
          >
            {{ nombreMes }}
            <span class="d-block etiqueta-estado">
              {{ mesesDisponibles.has(indice + 1) ? 'Generada' : 'No generada' }}
            </span>
          </button>
        </div>
      </div>
    </div>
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

.form-control:focus,
.form-select:focus {
  border-color: var(--bs-primary);
  box-shadow: 0 0 0 0.25rem rgba(var(--bs-primary-rgb), 0.15);
}

.btn-mes {
  border: 1px solid var(--bs-primary);
  color: var(--bs-primary);
  background: #fff;
  font-size: 0.82rem;
  padding: 0.4rem 0.25rem;
  border-radius: 0.4rem;
}

.btn-mes-seleccionado {
  background: var(--bs-primary);
  color: #fff;
}

.btn-mes-no-generada {
  border-color: var(--bs-border-color, #dee2e6);
  color: #adb5bd;
  background: #f8f9fa;
}

.etiqueta-estado {
  font-size: 0.66rem;
  opacity: 0.85;
}
</style>
