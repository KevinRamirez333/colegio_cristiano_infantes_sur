<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import ModalBase from '@/components/modales/ModalBase.vue';
import { cerrarModal } from '@/utils/modal';
import { etiquetaGrado, ordenarGrados } from '@/utils/ordenGrados';
import type { DocenteOpcionReporte, FiltrosReporteHorario, GradoOpcionReporte, SeccionCatalogoReporte } from './tipos';

const props = withDefaults(
  defineProps<{
    gradosCatalogo: GradoOpcionReporte[];
    seccionesCatalogo: SeccionCatalogoReporte[];
    docentesCatalogo: DocenteOpcionReporte[];
    guardando?: boolean;
    error?: string | null;
  }>(),
  {
    guardando: false,
    error: null,
  },
);

const emit = defineEmits<{
  generar: [filtros: FiltrosReporteHorario];
}>();

const tipoElegido = ref<'grado' | 'docente'>('grado');

const gradosOrdenados = computed(() => ordenarGrados(props.gradosCatalogo));
const idGradoElegido = ref<number | null>(null);

// Switch "¿Incluir todas las secciones del grado?": encendido pide solo el grado (el
// reporte imprime una cuadrícula por cada sección, indicando el docente de cada curso);
// apagado exige además elegir una sección puntual (una sola cuadrícula). Mismo criterio
// que el reporte de Alumnos Inscritos.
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

const docentesOrdenados = computed(() =>
  [...props.docentesCatalogo].sort((a, b) => `${a.nombre} ${a.apellido}`.localeCompare(`${b.nombre} ${b.apellido}`)),
);
const idDocenteElegido = ref<number | null>(null);

watch(tipoElegido, () => {
  idGradoElegido.value = null;
  incluirTodasSecciones.value = false;
  idSeccionElegida.value = null;
  idDocenteElegido.value = null;
});

const errorValidacion = computed(() => {
  if (tipoElegido.value === 'docente') {
    if (!idDocenteElegido.value) return 'Selecciona un docente';
    return null;
  }
  if (!idGradoElegido.value) return 'Selecciona un grado';
  if (!incluirTodasSecciones.value && !idSeccionElegida.value) return 'Selecciona una sección';
  return null;
});

const intentoGuardar = ref(false);
const mensajeError = computed(() => props.error ?? (intentoGuardar.value ? errorValidacion.value : null));

function guardar() {
  intentoGuardar.value = true;
  if (errorValidacion.value) return;

  if (tipoElegido.value === 'docente') {
    emit('generar', { tipo: 'docente', idGrado: null, idGradoSeccion: null, idDocente: idDocenteElegido.value });
    return;
  }

  emit('generar', {
    tipo: 'grado',
    idGrado: idGradoElegido.value,
    idGradoSeccion: incluirTodasSecciones.value ? null : idSeccionElegida.value,
    idDocente: null,
  });
}

function cerrar() {
  cerrarModal('modalReporteHorario');
}

function limpiarFormulario() {
  tipoElegido.value = 'grado';
  idGradoElegido.value = null;
  incluirTodasSecciones.value = false;
  idSeccionElegida.value = null;
  idDocenteElegido.value = null;
  intentoGuardar.value = false;
}

let elementoModal: HTMLElement | null = null;
onMounted(() => {
  elementoModal = document.getElementById('modalReporteHorario');
  elementoModal?.addEventListener('show.bs.modal', limpiarFormulario);
});
onUnmounted(() => {
  elementoModal?.removeEventListener('show.bs.modal', limpiarFormulario);
});

defineExpose({ cerrar });
</script>

<template>
  <ModalBase
    id="modalReporteHorario"
    icono="bi-file-earmark-pdf"
    titulo="Reporte de Horarios"
    texto-guardar="Generar Reporte"
    texto-guardando="Generando…"
    :error="mensajeError"
    :guardando="guardando"
    @guardar="guardar"
  >
    <div class="mb-3">
      <label class="etiqueta-campo form-label">Ver por <span class="text-danger">*</span></label>
      <select v-model="tipoElegido" class="form-select">
        <option value="grado">Grado</option>
        <option value="docente">Docente</option>
      </select>
    </div>

    <template v-if="tipoElegido === 'grado'">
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
          id="switchTodasSeccionesHorario"
          v-model="incluirTodasSecciones"
          class="form-check-input"
          type="checkbox"
          role="switch"
        />
        <label class="form-check-label small" for="switchTodasSeccionesHorario">
          ¿Incluir todas las secciones del grado?
        </label>
      </div>

      <div v-if="!incluirTodasSecciones" class="mb-2">
        <label class="etiqueta-campo form-label">Sección <span class="text-danger">*</span></label>
        <select v-model.number="idSeccionElegida" class="form-select" :disabled="!idGradoElegido">
          <option :value="null" disabled>Selecciona una sección…</option>
          <option v-for="seccion in seccionesDelGrado" :key="seccion.id_grado_seccion" :value="seccion.id_grado_seccion">
            {{ seccion.nombre }}
          </option>
        </select>
        <p v-if="idGradoElegido && seccionesDelGrado.length === 0" class="form-text">
          Este grado no tiene secciones activas.
        </p>
      </div>
    </template>

    <template v-else>
      <div class="mb-2">
        <label class="etiqueta-campo form-label">Docente <span class="text-danger">*</span></label>
        <select v-model.number="idDocenteElegido" class="form-select">
          <option :value="null" disabled>Selecciona un docente…</option>
          <option v-for="docente in docentesOrdenados" :key="docente.id_empleado" :value="docente.id_empleado">
            {{ docente.nombre }} {{ docente.apellido }}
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
