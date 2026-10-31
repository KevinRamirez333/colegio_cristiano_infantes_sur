<script setup lang="ts">
import { onMounted, onUnmounted, reactive } from 'vue';
import ModalBase from '@/components/modales/ModalBase.vue';
import type { DatosNuevoAlumno } from './tipos';
import { cerrarModal } from '@/utils/modal';

withDefaults(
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
  guardar: [datos: DatosNuevoAlumno];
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

function limpiarFormulario() {
  form.idAlumno = '';
  form.nombre = '';
  form.apellido = '';
  form.cui = '';
  form.fechaNacimiento = '';
  form.genero = '';
  form.direccion = '';
}

function guardar() {
  emit('guardar', {
    id_alumno: form.idAlumno,
    nombre: form.nombre,
    apellido: form.apellido,
    cui: form.cui,
    fecha_nacimiento: form.fechaNacimiento,
    genero: form.genero,
    direccion: form.direccion,
  });
}

function cerrar() {
  cerrarModal('modalCrearAlumno');
}

// Limpia los campos cada vez que se abre el modal, para que no arrastre
// los datos del estudiante creado en la apertura anterior.
let elementoModal: HTMLElement | null = null;
onMounted(() => {
  elementoModal = document.getElementById('modalCrearAlumno');
  elementoModal?.addEventListener('show.bs.modal', limpiarFormulario);
});
onUnmounted(() => {
  elementoModal?.removeEventListener('show.bs.modal', limpiarFormulario);
});

defineExpose({ cerrar });
</script>

<template>
  <ModalBase
    id="modalCrearAlumno"
    icono="bi-mortarboard"
    titulo="Crear Nuevo Estudiante"
    texto-guardar="Guardar Estudiante"
    :error="error"
    :guardando="guardando"
    @guardar="guardar"
  >
    <div class="row g-3">
      <div class="col-md-6">
        <label class="etiqueta-campo form-label">Código Personal <span class="text-danger">*</span></label>
        <input v-model="form.idAlumno" type="text" class="form-control" placeholder="ej: 20260045" />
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
