<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive, ref, watch } from 'vue';
import ModalBase from '@/components/modales/ModalBase.vue';
import api from '@/services/api';
import type { AlumnoParaInscripcion, DatosNuevaInscripcion, GradoPagado, SeccionParaInscripcion } from './tipos';
import { cerrarModal } from '@/utils/modal';
import { crearBuscadorListado } from '@/utils/buscadorListado';
import { fechaLocalHoy } from '@/utils/fechaLocal';
import { capitalizarTexto } from '@/utils/capitalizarTexto';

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

// El grado ya no se elige a mano: lo define el pago de inscripción del alumno (ver
// GET /inscripciones/validar-pago/:idAlumno). Al cambiar de alumno se resuelve de nuevo
// y se limpia la sección elegida, porque pertenecía al grado del alumno anterior.
const idSeccionElegido = ref<number | null>(null);
const gradoPagado = ref<GradoPagado>(null);
const cargandoGradoPagado = ref(false);
const errorGradoPagado = ref<string | null>(null);

watch(idAlumnoElegido, async (idAlumno) => {
  gradoPagado.value = null;
  errorGradoPagado.value = null;
  idSeccionElegido.value = null;
  if (!idAlumno) return;

  cargandoGradoPagado.value = true;
  try {
    const response = await api.get(`/inscripciones/validar-pago/${idAlumno}`);
    gradoPagado.value = response.data;
    if (!gradoPagado.value) {
      errorGradoPagado.value = 'Este alumno no tiene un pago de inscripción registrado para este ciclo.';
    }
  } catch (err: any) {
    gradoPagado.value = null;
    errorGradoPagado.value = err.response?.data?.message ?? 'No se pudo verificar el pago de inscripción de este alumno.';
  } finally {
    cargandoGradoPagado.value = false;
  }
});

// Solo las secciones del grado que el alumno pagó, con su cupo disponible (capacidad
// - inscritos) para poder deshabilitar en el <select> las que ya están llenas.
const seccionesDelGradoPagado = computed(() => {
  if (!gradoPagado.value) return [];
  const idGrado = gradoPagado.value.id_grado;
  return props.seccionesDisponibles.filter((s) => s.id_grado === idGrado);
});

function cupoDisponible(seccion: SeccionParaInscripcion): number {
  return seccion.capacidad - seccion.inscritos;
}

function limpiarFormulario() {
  form.fechaInscripcion = fechaLocalHoy();
  limpiarBusquedaAlumno();
  idSeccionElegido.value = null;
  gradoPagado.value = null;
  errorGradoPagado.value = null;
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
      <label class="etiqueta-campo form-label">Grado</label>
      <input
        type="text"
        class="form-control"
        disabled
        :value="
          cargandoGradoPagado
            ? 'Verificando pago…'
            : gradoPagado
              ? capitalizarTexto(gradoPagado.grado)
              : 'Selecciona un alumno'
        "
      />
      <div v-if="!cargandoGradoPagado && errorGradoPagado" class="form-text text-danger">
        {{ errorGradoPagado }}
      </div>
      <div v-else class="form-text">Lo define el grado que el alumno pagó en su inscripción.</div>
    </div>

    <div class="mb-3">
      <label class="etiqueta-campo form-label">Sección <span class="text-danger">*</span></label>
      <select v-model.number="idSeccionElegido" class="form-select" :disabled="!gradoPagado">
        <option :value="null" disabled>Selecciona una sección…</option>
        <option
          v-for="seccion in seccionesDelGradoPagado"
          :key="seccion.id_grado_seccion"
          :value="seccion.id_grado_seccion"
          :disabled="cupoDisponible(seccion) <= 0"
        >
          {{ seccion.nombre }} (Cupo: {{ Math.max(cupoDisponible(seccion), 0) }}/{{ seccion.capacidad }})
        </option>
      </select>
      <div v-if="gradoPagado && seccionesDelGradoPagado.length === 0" class="form-text">
        No hay secciones activas para este grado. Ve a Gestión de Grados para crear una.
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
