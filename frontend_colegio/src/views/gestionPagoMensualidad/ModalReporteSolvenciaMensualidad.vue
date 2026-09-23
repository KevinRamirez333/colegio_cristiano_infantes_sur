<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue';
import ModalBase from '@/components/modales/ModalBase.vue';
import { cerrarModal } from '@/utils/modal';
import { crearBuscadorListado } from '@/utils/buscadorListado';
import type { AlumnoOpcion, CicloOpcion, FiltrosReporteSolvenciaMensualidad } from './tipos';

const props = withDefaults(
  defineProps<{
    alumnos: AlumnoOpcion[];
    ciclos: CicloOpcion[];
    guardando?: boolean;
    error?: string | null;
  }>(),
  {
    guardando: false,
    error: null,
  },
);

const emit = defineEmits<{
  generar: [filtros: FiltrosReporteSolvenciaMensualidad];
}>();

function textoAlumno(alumno: AlumnoOpcion) {
  return `${alumno.nombre} ${alumno.apellido} (${alumno.id_alumno})`;
}

const {
  textoBuscado: textoAlumnoBuscado,
  idElegido: idAlumnoElegido,
  opcionesFiltradas: alumnosFiltrados,
  limpiar: limpiarBusquedaAlumno,
} = crearBuscadorListado(
  computed(() => props.alumnos),
  (a) => a.id_alumno,
  textoAlumno,
);

const idCicloElegido = ref<number | null>(null);
const intentoGuardar = ref(false);

const errorValidacion = computed(() => {
  if (!idAlumnoElegido.value) return 'Selecciona un alumno de la lista';
  if (!idCicloElegido.value) return 'Selecciona un ciclo escolar';
  return null;
});

const mensajeError = computed(
  () => props.error ?? (intentoGuardar.value ? errorValidacion.value : null),
);

function guardar() {
  intentoGuardar.value = true;
  if (errorValidacion.value) return;

  emit('generar', {
    idAlumno: idAlumnoElegido.value as string,
    idCiclo: idCicloElegido.value as number,
  });
}

function cerrar() {
  cerrarModal('modalReporteSolvenciaMensualidad');
}

// Al abrir el modal se limpia el formulario y se preselecciona el ciclo activo (si
// existe), igual que ModalReporteIngresoMensualidad, pero el select queda editable
// para poder consultar la solvencia de un ciclo cerrado.
function limpiarFormulario() {
  limpiarBusquedaAlumno();
  idCicloElegido.value = props.ciclos.find((c) => c.estado === 'activo')?.id_ciclo ?? null;
  intentoGuardar.value = false;
}

let elementoModal: HTMLElement | null = null;
onMounted(() => {
  elementoModal = document.getElementById('modalReporteSolvenciaMensualidad');
  elementoModal?.addEventListener('show.bs.modal', limpiarFormulario);
});
onUnmounted(() => {
  elementoModal?.removeEventListener('show.bs.modal', limpiarFormulario);
});

defineExpose({ cerrar });
</script>

<template>
  <ModalBase
    id="modalReporteSolvenciaMensualidad"
    icono="bi-file-earmark-pdf"
    titulo="Reporte de Solvencia de Mensualidad"
    texto-guardar="Generar Reporte"
    texto-guardando="Generando…"
    :error="mensajeError"
    :guardando="guardando"
    @guardar="guardar"
  >
    <div class="mb-3">
      <label class="etiqueta-campo form-label">Alumno <span class="text-danger">*</span></label>
      <input
        v-model="textoAlumnoBuscado"
        list="listaAlumnosReporteSolvencia"
        type="text"
        class="form-control"
        placeholder="Escribe para buscar un alumno…"
        autocomplete="off"
      />
      <datalist id="listaAlumnosReporteSolvencia">
        <option v-for="alumno in alumnosFiltrados" :key="alumno.id_alumno" :value="textoAlumno(alumno)" />
      </datalist>
    </div>

    <div class="mb-3">
      <label class="etiqueta-campo form-label">Ciclo Escolar <span class="text-danger">*</span></label>
      <select v-model.number="idCicloElegido" class="form-select">
        <option :value="null" disabled>Selecciona un ciclo…</option>
        <option v-for="ciclo in ciclos" :key="ciclo.id_ciclo" :value="ciclo.id_ciclo">
          {{ ciclo.anio }}<template v-if="ciclo.estado === 'cerrado'"> (Cerrado)</template>
        </option>
      </select>
      <div class="form-text">El reporte muestra las mensualidades de enero a octubre de ese ciclo.</div>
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
