<script setup lang="ts">
import { onMounted, onUnmounted, reactive, watch } from 'vue';
import ModalBase from '@/components/modales/ModalBase.vue';
import type { Alumno, DatosEdicionAlumno } from './tipos';
import { cerrarModal } from '@/utils/modal';

const props = withDefaults(
  defineProps<{
    alumno: Alumno | null;
    guardando?: boolean;
    error?: string | null;
  }>(),
  {
    guardando: false,
    error: null,
  },
);

const emit = defineEmits<{
  guardar: [datos: DatosEdicionAlumno];
}>();

const form = reactive({
  idAlumno: '',
  nombre: '',
  apellido: '',
  cui: '',
  fechaNacimiento: '',
  genero: '' as 'M' | 'F' | '',
  direccion: '',
});

// fecha_nacimiento llega como fecha/hora completa (el driver de MySQL serializa DATE como
// Date), por eso se recorta a los primeros 10 caracteres (yyyy-MM-dd) que espera <input type="date">.
function cargarFormulario(alumno: Alumno | null) {
  form.idAlumno = alumno?.id_alumno ?? '';
  form.nombre = alumno?.nombre ?? '';
  form.apellido = alumno?.apellido ?? '';
  form.cui = alumno?.cui ?? '';
  form.fechaNacimiento = alumno?.fecha_nacimiento ? String(alumno.fecha_nacimiento).slice(0, 10) : '';
  form.genero = alumno?.genero ?? '';
  form.direccion = alumno?.direccion ?? '';
}

// Precarga el formulario cada vez que se selecciona un estudiante distinto para editar.
watch(() => props.alumno, cargarFormulario, { immediate: true });

// Si se reabre el modal para el mismo estudiante (misma referencia, el watch de arriba
// no se dispara), se vuelve a cargar desde props.alumno para descartar cualquier
// cambio sin guardar de una apertura anterior.
function recargarAlAbrir() {
  cargarFormulario(props.alumno);
}
let elementoModal: HTMLElement | null = null;
onMounted(() => {
  elementoModal = document.getElementById('modalEditarAlumno');
  elementoModal?.addEventListener('show.bs.modal', recargarAlAbrir);
});
onUnmounted(() => {
  elementoModal?.removeEventListener('show.bs.modal', recargarAlAbrir);
});

function guardar() {
  if (!props.alumno) {
    return;
  }
  emit('guardar', {
    id_alumno: props.alumno.id_alumno,
    nombre: form.nombre,
    apellido: form.apellido,
    cui: form.cui,
    fecha_nacimiento: form.fechaNacimiento,
    genero: form.genero,
    direccion: form.direccion,
  });
}

function cerrar() {
  cerrarModal('modalEditarAlumno');
}

defineExpose({ cerrar });
</script>

<template>
  <ModalBase
    id="modalEditarAlumno"
    icono="bi-pencil-square"
    titulo="Editar Estudiante"
    texto-guardar="Guardar Cambios"
    :error="error"
    :guardando="guardando"
    @guardar="guardar"
  >
    <div class="row g-3">
      <div class="col-md-6">
        <label class="etiqueta-campo form-label">Código Personal</label>
        <input :value="form.idAlumno" type="text" class="form-control" disabled />
      </div>
      <div class="col-md-6">
        <label class="etiqueta-campo form-label">CUI <span class="text-danger">*</span></label>
        <input
          v-model="form.cui"
          type="text"
          inputmode="numeric"
          maxlength="13"
          class="form-control"
          placeholder="13 dígitos, ej: 1234567890101"
        />
      </div>

      <div class="col-md-6">
        <label class="etiqueta-campo form-label">Nombre <span class="text-danger">*</span></label>
        <input v-model="form.nombre" type="text" class="form-control" placeholder="ej: María" />
      </div>
      <div class="col-md-6">
        <label class="etiqueta-campo form-label">Apellido <span class="text-danger">*</span></label>
        <input v-model="form.apellido" type="text" class="form-control" placeholder="ej: González" />
      </div>

      <div class="col-md-6">
        <label class="etiqueta-campo form-label">Fecha de Nacimiento <span class="text-danger">*</span></label>
        <input v-model="form.fechaNacimiento" type="date" class="form-control" />
      </div>
      <div class="col-md-6">
        <label class="etiqueta-campo form-label">Género <span class="text-danger">*</span></label>
        <select v-model="form.genero" class="form-select">
          <option value="" disabled>Selecciona un género…</option>
          <option value="M">Masculino</option>
          <option value="F">Femenino</option>
        </select>
      </div>

      <div class="col-12">
        <label class="etiqueta-campo form-label">Dirección <span class="text-danger">*</span></label>
        <input v-model="form.direccion" type="text" class="form-control" placeholder="ej: 3a avenida 5-10 zona 1" />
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

.form-control:focus,
.form-select:focus {
  border-color: var(--bs-primary);
  box-shadow: 0 0 0 0.25rem rgba(var(--bs-primary-rgb), 0.15);
}
</style>
