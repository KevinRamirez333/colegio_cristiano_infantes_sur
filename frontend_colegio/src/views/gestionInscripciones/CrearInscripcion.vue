<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive } from 'vue';
import ModalBase from '@/components/modales/ModalBase.vue';
import type { AlumnoParaInscripcion, DatosNuevaInscripcion, SeccionParaInscripcion } from './tipos';
import { cerrarModal } from '@/utils/modal';
import { crearBuscadorListado } from '@/utils/buscadorListado';
import { fechaLocalHoy } from '@/utils/fechaLocal';

const props = withDefaults(
  defineProps<{
    alumnosDisponibles?: AlumnoParaInscripcion[];
    seccionesDisponibles?: SeccionParaInscripcion[];
    guardando?: boolean;
    error?: string | null;
  }>(),
  {
    alumnosDisponibles: () => [],
    seccionesDisponibles: () => [],
    guardando: false,
    error: null,
  },
);

const emit = defineEmits<{
  guardar: [datos: DatosNuevaInscripcion];
}>();

const form = reactive({
  fechaInscripcion: fechaLocalHoy(),
});

function textoAlumno(alumno: AlumnoParaInscripcion) {
  return `${alumno.nombre} ${alumno.apellido} (${alumno.id_alumno})`;
}

const {
  textoBuscado: textoAlumnoBuscado,
  idElegido: idAlumnoElegido,
  opcionesFiltradas: alumnosFiltrados,
  limpiar: limpiarBusquedaAlumno,
} = crearBuscadorListado(
  computed(() => props.alumnosDisponibles),
  (a) => a.id_alumno,
  textoAlumno,
);

function textoSeccion(seccion: SeccionParaInscripcion) {
  return `${seccion.grado} — ${seccion.nombre}`;
}

const {
  textoBuscado: textoSeccionBuscado,
  idElegido: idSeccionElegido,
  opcionesFiltradas: seccionesFiltradas,
  limpiar: limpiarBusquedaSeccion,
} = crearBuscadorListado(
  computed(() => props.seccionesDisponibles),
  (s) => s.id_grado_seccion,
  textoSeccion,
);

function limpiarFormulario() {
  form.fechaInscripcion = fechaLocalHoy();
  limpiarBusquedaAlumno();
  limpiarBusquedaSeccion();
}

function guardar() {
  if (!idAlumnoElegido.value || !idSeccionElegido.value || !form.fechaInscripcion) {
    return;
  }
  emit('guardar', {
    id_alumno: idAlumnoElegido.value,
    id_grado_seccion: idSeccionElegido.value,
    fecha_inscripcion: form.fechaInscripcion,
  });
}

function cerrar() {
  cerrarModal('modalCrearInscripcion');
}

// Limpia los campos (incluida la fecha, que vuelve a tomar el día de hoy) cada vez
// que se abre el modal, para que no arrastre los datos de la inscripción anterior.
let elementoModal: HTMLElement | null = null;
onMounted(() => {
  elementoModal = document.getElementById('modalCrearInscripcion');
  elementoModal?.addEventListener('show.bs.modal', limpiarFormulario);
});
onUnmounted(() => {
  elementoModal?.removeEventListener('show.bs.modal', limpiarFormulario);
});

defineExpose({ cerrar });
</script>

<template>
  <ModalBase
    id="modalCrearInscripcion"
    icono="bi-person-plus"
    titulo="Nueva Inscripción"
    texto-guardar="Guardar Inscripción"
    :error="error"
    :guardando="guardando"
    :deshabilitar-guardar="!idAlumnoElegido || !idSeccionElegido || !form.fechaInscripcion"
    @guardar="guardar"
  >
    <div class="mb-3">
      <label class="etiqueta-campo form-label">Alumno <span class="text-danger">*</span></label>
      <input
        v-model="textoAlumnoBuscado"
        list="listaAlumnosInscripcion"
        type="text"
        class="form-control"
        placeholder="Escribe para buscar un alumno…"
        autocomplete="off"
      />
      <datalist id="listaAlumnosInscripcion">
        <option v-for="alumno in alumnosFiltrados" :key="alumno.id_alumno" :value="textoAlumno(alumno)" />
      </datalist>
      <div v-if="alumnosDisponibles.length === 0" class="form-text">
        No hay alumnos disponibles para inscribir. Ve a Gestión de Estudiantes para crear uno o
        verifica que no todos ya estén inscritos este ciclo.
      </div>
    </div>

    <div class="mb-3">
      <label class="etiqueta-campo form-label">Grado y Sección <span class="text-danger">*</span></label>
      <input
        v-model="textoSeccionBuscado"
        list="listaSeccionesInscripcion"
        type="text"
        class="form-control"
        placeholder="Escribe para buscar un grado y sección…"
        autocomplete="off"
      />
      <datalist id="listaSeccionesInscripcion">
        <option v-for="seccion in seccionesFiltradas" :key="seccion.id_grado_seccion" :value="textoSeccion(seccion)" />
      </datalist>
      <div v-if="seccionesDisponibles.length === 0" class="form-text">
        No hay secciones activas. Ve a Gestión de Grados para crear una.
      </div>
    </div>

    <div class="mb-3">
      <label class="etiqueta-campo form-label">Fecha de Inscripción <span class="text-danger">*</span></label>
      <input v-model="form.fechaInscripcion" type="date" class="form-control" />
      <div class="form-text">
        Se prellena con la fecha de hoy; cámbiala solo si estás registrando una inscripción de un día
        distinto.
      </div>
    </div>
  </ModalBase>
</template>

<style scoped>
/* Header/footer y sus estilos ahora los resuelve ModalBase.vue. Aquí solo queda
   lo específico del contenido de este formulario. */
.etiqueta-campo {
  font-size: 0.76rem;
  font-weight: 600;
  color: var(--bs-dark);
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.form-control:focus {
  border-color: var(--bs-primary);
  box-shadow: 0 0 0 0.25rem rgba(var(--bs-primary-rgb), 0.15);
}
</style>
