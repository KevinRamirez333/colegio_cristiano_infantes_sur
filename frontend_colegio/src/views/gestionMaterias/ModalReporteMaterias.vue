<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue';
import ModalBase from '@/components/modales/ModalBase.vue';
import { cerrarModal } from '@/utils/modal';
import { etiquetaGrado, ordenarGrados } from '@/views/gestionCalificaciones/ordenGrados';
import type { FiltrosReporteMaterias, GradoOpcionReporte } from './tipos';

const props = withDefaults(
  defineProps<{
    gradosCatalogo: GradoOpcionReporte[];
    guardando?: boolean;
    error?: string | null;
  }>(),
  {
    guardando: false,
    error: null,
  },
);

const emit = defineEmits<{
  generar: [filtros: FiltrosReporteMaterias];
}>();

const gradosOrdenados = computed(() => ordenarGrados(props.gradosCatalogo));

const idGradoElegido = ref<number | null>(null);

// Switch "¿Necesita las materias de todos los grados?": encendido oculta el select de
// Grado y trae el catálogo completo (una tabla por grado); apagado exige elegir un
// grado puntual, mismo criterio que "todas las secciones" en el reporte de Alumnos
// Inscritos, solo que aquí el filtro que se vuelve opcional es el grado mismo.
const incluirTodosLosGrados = ref(false);

const errorValidacion = computed(() => {
  if (!incluirTodosLosGrados.value && !idGradoElegido.value) return 'Selecciona un grado';
  return null;
});

const intentoGuardar = ref(false);
const mensajeError = computed(() => props.error ?? (intentoGuardar.value ? errorValidacion.value : null));

function guardar() {
  intentoGuardar.value = true;
  if (errorValidacion.value) return;

  emit('generar', {
    idGrado: incluirTodosLosGrados.value ? null : (idGradoElegido.value as number),
  });
}

function cerrar() {
  cerrarModal('modalReporteMaterias');
}

function limpiarFormulario() {
  idGradoElegido.value = null;
  incluirTodosLosGrados.value = false;
  intentoGuardar.value = false;
}

let elementoModal: HTMLElement | null = null;
onMounted(() => {
  elementoModal = document.getElementById('modalReporteMaterias');
  elementoModal?.addEventListener('show.bs.modal', limpiarFormulario);
});
onUnmounted(() => {
  elementoModal?.removeEventListener('show.bs.modal', limpiarFormulario);
});

defineExpose({ cerrar });
</script>

<template>
  <ModalBase
    id="modalReporteMaterias"
    icono="bi-file-earmark-pdf"
    titulo="Reporte de Materias Disponibles"
    texto-guardar="Generar Reporte"
    texto-guardando="Generando…"
    :error="mensajeError"
    :guardando="guardando"
    @guardar="guardar"
  >
    <div class="form-check form-switch mb-3">
      <input
        id="switchTodosGrados"
        v-model="incluirTodosLosGrados"
        class="form-check-input"
        type="checkbox"
        role="switch"
      />
      <label class="form-check-label small" for="switchTodosGrados">
        ¿Necesita las materias de todos los grados?
      </label>
    </div>

    <div v-if="!incluirTodosLosGrados" class="mb-2">
      <label class="etiqueta-campo form-label">Grado <span class="text-danger">*</span></label>
      <select v-model.number="idGradoElegido" class="form-select">
        <option :value="null" disabled>Selecciona un grado…</option>
        <option v-for="grado in gradosOrdenados" :key="grado.id_grado" :value="grado.id_grado">
          {{ etiquetaGrado(grado) }}
        </option>
      </select>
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

.form-select:focus {
  border-color: var(--bs-primary);
  box-shadow: 0 0 0 0.25rem rgba(var(--bs-primary-rgb), 0.15);
}
</style>
