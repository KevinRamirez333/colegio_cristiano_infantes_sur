<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive } from 'vue';
import ModalBase from '@/components/modales/ModalBase.vue';
import type { AlumnoDisponible, DatosNuevaSuspension } from './tipos';
import { cerrarModal } from '@/utils/modal';
import { crearBuscadorListado } from '@/utils/buscadorListado';

const props = withDefaults(
  defineProps<{
    catalogoAlumnos: AlumnoDisponible[];
    guardando?: boolean;
    error?: string | null;
  }>(),
  {
    guardando: false,
    error: null,
  },
);

const emit = defineEmits<{
  guardar: [datos: DatosNuevaSuspension];
}>();

const form = reactive({
  motivo: '',
  fecha_inicio: '',
  fecha_fin: '',
  observaciones: '',
});

function textoOpcion(alumno: AlumnoDisponible) {
  return `${alumno.id_alumno} — ${alumno.nombre} ${alumno.apellido}`;
}

const alumnosActivos = computed(() => props.catalogoAlumnos.filter((alumno) => alumno.estado === 'activo'));

const {
  textoBuscado: textoAlumnoBuscado,
  idElegido: idAlumnoElegido,
  opcionesFiltradas,
  limpiar: limpiarBusquedaAlumno,
} = crearBuscadorListado(alumnosActivos, (a) => a.id_alumno, textoOpcion);

function limpiarFormulario() {
  form.motivo = '';
  form.fecha_inicio = '';
  form.fecha_fin = '';
  form.observaciones = '';
  limpiarBusquedaAlumno();
}

function guardar() {
  if (!idAlumnoElegido.value) {
    return;
  }
  emit('guardar', {
    id_alumno: idAlumnoElegido.value,
    motivo: form.motivo,
    fecha_inicio: form.fecha_inicio,
    fecha_fin: form.fecha_fin,
    observaciones: form.observaciones,
  });
}

function cerrar() {
  cerrarModal('modalCrearSuspension');
}

// Limpia los campos cada vez que se abre el modal, para que no arrastre
// los datos de la suspensión creada en la apertura anterior.
let elementoModal: HTMLElement | null = null;
onMounted(() => {
  elementoModal = document.getElementById('modalCrearSuspension');
  elementoModal?.addEventListener('show.bs.modal', limpiarFormulario);
});
onUnmounted(() => {
  elementoModal?.removeEventListener('show.bs.modal', limpiarFormulario);
});

defineExpose({ cerrar });
</script>

<template>
  <ModalBase
    id="modalCrearSuspension"
    icono="bi-exclamation-octagon"
    titulo="Registrar Nueva Suspensión"
    texto-guardar="Guardar Suspensión"
    :error="error"
    :guardando="guardando"
    :deshabilitar-guardar="!idAlumnoElegido"
    @guardar="guardar"
  >
    <div class="mb-3">
      <label class="etiqueta-campo form-label">Alumno <span class="text-danger">*</span></label>
      <input
        v-model="textoAlumnoBuscado"
        list="listaAlumnosSuspension"
        type="text"
        class="form-control"
        placeholder="Escribe para buscar un alumno…"
        autocomplete="off"
      />
      <datalist id="listaAlumnosSuspension">
        <option v-for="alumno in opcionesFiltradas" :key="alumno.id_alumno" :value="textoOpcion(alumno)" />
      </datalist>
    </div>

    <div class="mb-3">
      <label class="etiqueta-campo form-label">Motivo <span class="text-danger">*</span></label>
      <textarea v-model="form.motivo" class="form-control" rows="2" placeholder="Motivo de la suspensión"></textarea>
    </div>

    <div class="row g-2">
      <div class="col-6">
        <label class="etiqueta-campo form-label">Fecha Inicio <span class="text-danger">*</span></label>
        <input v-model="form.fecha_inicio" type="date" class="form-control" />
      </div>
      <div class="col-6">
        <label class="etiqueta-campo form-label">Fecha Fin <span class="text-danger">*</span></label>
        <input v-model="form.fecha_fin" type="date" class="form-control" />
      </div>
    </div>

    <div class="mb-3 mt-3">
      <label class="etiqueta-campo form-label">Observaciones</label>
      <textarea v-model="form.observaciones" class="form-control" rows="2" placeholder="Observaciones (opcional)"></textarea>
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
