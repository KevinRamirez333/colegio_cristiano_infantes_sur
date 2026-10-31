<script setup lang="ts">
import { onMounted, onUnmounted, reactive, watch } from 'vue';
import ModalBase from '@/components/modales/ModalBase.vue';
import type { DatosEdicionEncargado, Encargado } from './tipos';
import { cerrarModal } from '@/utils/modal';
import { soloDigitos } from '@/utils/validacionNumerica';

const props = withDefaults(
  defineProps<{
    encargado: Encargado | null;
    guardando?: boolean;
    error?: string | null;
  }>(),
  {
    guardando: false,
    error: null,
  },
);

const emit = defineEmits<{
  guardar: [datos: DatosEdicionEncargado];
}>();

const form = reactive({
  nombre: '',
  apellido: '',
  dpi: '',
  telefono: '',
  direccion: '',
});

function cargarFormulario(encargado: Encargado | null) {
  form.nombre = encargado?.nombre ?? '';
  form.apellido = encargado?.apellido ?? '';
  form.dpi = encargado?.dpi ?? '';
  form.telefono = encargado?.telefono ?? '';
  form.direccion = encargado?.direccion ?? '';
}

// Precarga el formulario cada vez que se selecciona un encargado distinto para editar.
watch(() => props.encargado, cargarFormulario, { immediate: true });

// Si se reabre el modal para el mismo encargado (misma referencia, el watch de arriba
// no se dispara), se vuelve a cargar desde props.encargado para descartar cualquier
// cambio sin guardar de una apertura anterior.
function recargarAlAbrir() {
  cargarFormulario(props.encargado);
}
let elementoModal: HTMLElement | null = null;
onMounted(() => {
  elementoModal = document.getElementById('modalEditarEncargado');
  elementoModal?.addEventListener('show.bs.modal', recargarAlAbrir);
});
onUnmounted(() => {
  elementoModal?.removeEventListener('show.bs.modal', recargarAlAbrir);
});

function onInputDpi() {
  form.dpi = soloDigitos(form.dpi, 13);
}

function onInputTelefono() {
  form.telefono = soloDigitos(form.telefono, 8);
}

function guardar() {
  if (!props.encargado) {
    return;
  }
  emit('guardar', {
    id_encargado: props.encargado.id_encargado,
    nombre: form.nombre,
    apellido: form.apellido,
    dpi: form.dpi,
    telefono: form.telefono,
    direccion: form.direccion,
  });
}

function cerrar() {
  cerrarModal('modalEditarEncargado');
}

defineExpose({ cerrar });
</script>

<template>
  <ModalBase
    id="modalEditarEncargado"
    icono="bi-pencil-square"
    titulo="Editar Encargado"
    texto-guardar="Guardar Cambios"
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
