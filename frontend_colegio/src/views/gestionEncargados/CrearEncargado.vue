<script setup lang="ts">
import { onMounted, onUnmounted, reactive } from 'vue';
import ModalBase from '@/components/modales/ModalBase.vue';
import type { DatosNuevoEncargado } from './tipos';
import { cerrarModal } from '@/utils/modal';
import { soloDigitos } from '@/utils/validacionNumerica';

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
  guardar: [datos: DatosNuevoEncargado];
}>();

const form = reactive({
  nombre: '',
  apellido: '',
  dpi: '',
  telefono: '',
  direccion: '',
});

function limpiarFormulario() {
  form.nombre = '';
  form.apellido = '';
  form.dpi = '';
  form.telefono = '';
  form.direccion = '';
}

function onInputDpi() {
  form.dpi = soloDigitos(form.dpi, 13);
}

function onInputTelefono() {
  form.telefono = soloDigitos(form.telefono, 8);
}

function guardar() {
  emit('guardar', {
    nombre: form.nombre,
    apellido: form.apellido,
    dpi: form.dpi,
    telefono: form.telefono,
    direccion: form.direccion,
  });
}

function cerrar() {
  cerrarModal('modalCrearEncargado');
}

// Limpia los campos cada vez que se abre el modal, para que no arrastre
// los datos del encargado creado en la apertura anterior.
let elementoModal: HTMLElement | null = null;
onMounted(() => {
  elementoModal = document.getElementById('modalCrearEncargado');
  elementoModal?.addEventListener('show.bs.modal', limpiarFormulario);
});
onUnmounted(() => {
  elementoModal?.removeEventListener('show.bs.modal', limpiarFormulario);
});

defineExpose({ cerrar });
</script>

<template>
  <ModalBase
    id="modalCrearEncargado"
    icono="bi-people"
    titulo="Crear Nuevo Encargado"
    texto-guardar="Guardar Encargado"
    :error="error"
    :guardando="guardando"
    @guardar="guardar"
  >
    <div class="row g-3">
      <div class="col-md-6">
        <label class="etiqueta-campo form-label">Nombre <span class="text-danger">*</span></label>
        <input v-model="form.nombre" type="text" class="form-control" placeholder="ej: María" />
      </div>
      <div class="col-md-6">
        <label class="etiqueta-campo form-label">Apellido <span class="text-danger">*</span></label>
        <input v-model="form.apellido" type="text" class="form-control" placeholder="ej: González" />
      </div>

      <div class="col-md-6">
        <label class="etiqueta-campo form-label">DPI <span class="text-danger">*</span></label>
        <input
          v-model="form.dpi"
          type="text"
          inputmode="numeric"
          maxlength="13"
          class="form-control"
          placeholder="13 dígitos, ej: 1234567890101"
          @input="onInputDpi"
        />
      </div>
      <div class="col-md-6">
        <label class="etiqueta-campo form-label">Teléfono <span class="text-danger">*</span></label>
        <input
          v-model="form.telefono"
          type="text"
          inputmode="numeric"
          maxlength="8"
          class="form-control"
          placeholder="8 dígitos, ej: 55555555"
          @input="onInputTelefono"
        />
      </div>
      <div class="col-md-6">
        <label class="etiqueta-campo form-label">Dirección</label>
        <input v-model="form.direccion" type="text" class="form-control" placeholder="Opcional. ej: 3a avenida 5-10 zona 1" />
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
