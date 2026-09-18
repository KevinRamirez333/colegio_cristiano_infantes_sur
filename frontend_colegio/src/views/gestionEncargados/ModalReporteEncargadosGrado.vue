<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import ModalBase from '@/components/modales/ModalBase.vue';
import { cerrarModal } from '@/utils/modal';
import { etiquetaGrado, ordenarGrados } from '@/views/gestionCalificaciones/ordenGrados';
import type { FiltrosReporteEncargadosGrado, GradoOpcionReporte, SeccionCatalogoReporte } from './tipos';

const props = withDefaults(
  defineProps<{
    gradosCatalogo: GradoOpcionReporte[];
    seccionesCatalogo: SeccionCatalogoReporte[];
    guardando?: boolean;
    error?: string | null;
  }>(),
  {
    guardando: false,
    error: null,
  },
);

const emit = defineEmits<{
  generar: [filtros: FiltrosReporteEncargadosGrado];
}>();

const gradosOrdenados = computed(() => ordenarGrados(props.gradosCatalogo));

const idGradoElegido = ref<number | null>(null);

// Switch "¿Incluir todas las secciones del grado?": encendido pide solo el grado (el
// reporte imprime una tabla por cada sección); apagado exige además elegir una sección
// puntual (una sola tabla). Mismo criterio que ModalReporteAlumnosInscritos.vue.
const incluirTodasSecciones = ref(false);

const idSeccionElegida = ref<number | null>(null);

const seccionesDelGrado = computed(() =>
  props.seccionesCatalogo.filter((s) => s.id_grado === idGradoElegido.value && s.estado === 'activo'),
);

watch(idGradoElegido, () => {
  idSeccionElegida.value = null;
});

watch(incluirTodasSecciones, () => {
  idSeccionElegida.value = null;
});

const errorValidacion = computed(() => {
  if (!idGradoElegido.value) return 'Selecciona un grado';
  if (!incluirTodasSecciones.value && !idSeccionElegida.value) return 'Selecciona una sección';
  return null;
});

const intentoGuardar = ref(false);
const mensajeError = computed(() => props.error ?? (intentoGuardar.value ? errorValidacion.value : null));

function guardar() {
  intentoGuardar.value = true;
  if (errorValidacion.value) return;

  emit('generar', {
    idGrado: idGradoElegido.value as number,
    idSeccion: incluirTodasSecciones.value ? null : (idSeccionElegida.value as number),
  });
}

function cerrar() {
  cerrarModal('modalReporteEncargadosGrado');
}

function limpiarFormulario() {
  idGradoElegido.value = null;
  incluirTodasSecciones.value = false;
  idSeccionElegida.value = null;
  intentoGuardar.value = false;
}

let elementoModal: HTMLElement | null = null;
onMounted(() => {
  elementoModal = document.getElementById('modalReporteEncargadosGrado');
  elementoModal?.addEventListener('show.bs.modal', limpiarFormulario);
});
onUnmounted(() => {
  elementoModal?.removeEventListener('show.bs.modal', limpiarFormulario);
});

defineExpose({ cerrar });
</script>

<template>
  <ModalBase
    id="modalReporteEncargadosGrado"
    icono="bi-file-earmark-pdf"
    titulo="Reporte de Encargados de Alumnos"
    texto-guardar="Generar Reporte"
    texto-guardando="Generando…"
    :error="mensajeError"
    :guardando="guardando"
    @guardar="guardar"
  >
    <div class="mb-3">
      <label class="etiqueta-campo form-label">Grado <span class="text-danger">*</span></label>
      <select v-model.number="idGradoElegido" class="form-select">
        <option :value="null" disabled>Selecciona un grado…</option>
        <option v-for="grado in gradosOrdenados" :key="grado.id_grado" :value="grado.id_grado">
          {{ etiquetaGrado(grado) }}
        </option>
      </select>
    </div>

    <div class="form-check form-switch mb-3">
      <input
        id="switchTodasSeccionesEncargados"
        v-model="incluirTodasSecciones"
        class="form-check-input"
        type="checkbox"
        role="switch"
      />
      <label class="form-check-label small" for="switchTodasSeccionesEncargados">
        ¿Incluir todas las secciones del grado?
      </label>
    </div>

    <div v-if="!incluirTodasSecciones" class="mb-2">
      <label class="etiqueta-campo form-label">Sección <span class="text-danger">*</span></label>
      <select v-model.number="idSeccionElegida" class="form-select" :disabled="!idGradoElegido">
        <option :value="null" disabled>Selecciona una sección…</option>
        <option v-for="seccion in seccionesDelGrado" :key="seccion.id_seccion" :value="seccion.id_seccion">
          {{ seccion.nombre }}
        </option>
      </select>
      <p v-if="idGradoElegido && seccionesDelGrado.length === 0" class="form-text">
        Este grado no tiene secciones activas.
      </p>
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
