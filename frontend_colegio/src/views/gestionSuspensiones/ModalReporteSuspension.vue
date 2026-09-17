<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue';
import ModalBase from '@/components/modales/ModalBase.vue';
import { cerrarModal } from '@/utils/modal';
import type { FiltrosReporteSuspension } from './tipos';

const props = withDefaults(
  defineProps<{
    guardando?: boolean;
    error?: string | null;
  }>(),
  {
    guardando: false,
    error: null,
  },
);

const emit = defineEmits<{
  generar: [filtros: FiltrosReporteSuspension];
}>();

const fechaInicio = ref('');
const fechaFin = ref('');
const intentoGuardar = ref(false);

const errorValidacion = computed(() => {
  if (!fechaInicio.value) return 'La fecha desde es requerida';
  if (!fechaFin.value) return 'La fecha hasta es requerida';
  if (fechaInicio.value > fechaFin.value) return 'La fecha desde no puede ser mayor a la fecha hasta';
  return null;
});

const mensajeError = computed(() => props.error ?? (intentoGuardar.value ? errorValidacion.value : null));

function guardar() {
  intentoGuardar.value = true;
  if (errorValidacion.value) return;

  emit('generar', {
    fechaInicio: fechaInicio.value,
    fechaFin: fechaFin.value,
  });
}

function cerrar() {
  cerrarModal('modalReporteSuspension');
}

function limpiarFormulario() {
  fechaInicio.value = '';
  fechaFin.value = '';
  intentoGuardar.value = false;
}

let elementoModal: HTMLElement | null = null;
onMounted(() => {
  elementoModal = document.getElementById('modalReporteSuspension');
  elementoModal?.addEventListener('show.bs.modal', limpiarFormulario);
});
onUnmounted(() => {
  elementoModal?.removeEventListener('show.bs.modal', limpiarFormulario);
});

defineExpose({ cerrar });
</script>

<template>
  <ModalBase
    id="modalReporteSuspension"
    icono="bi-file-earmark-pdf"
    titulo="Reporte de Suspensiones por Periodo"
    texto-guardar="Generar Reporte"
    texto-guardando="Generando…"
    :error="mensajeError"
    :guardando="guardando"
    @guardar="guardar"
  >
    <div class="row">
      <div class="col-12 col-md-6 mb-3">
        <label class="etiqueta-campo form-label">Fecha Desde <span class="text-danger">*</span></label>
        <input v-model="fechaInicio" type="date" class="form-control" />
      </div>
      <div class="col-12 col-md-6 mb-3">
        <label class="etiqueta-campo form-label">Fecha Hasta <span class="text-danger">*</span></label>
        <input v-model="fechaFin" type="date" class="form-control" />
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
</style>
