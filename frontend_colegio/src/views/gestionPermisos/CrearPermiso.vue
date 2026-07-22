<script setup lang="ts">
import { onMounted, onUnmounted, reactive } from 'vue';
import ModalBase from '@/components/modales/ModalBase.vue';
import type { DatosNuevoPermiso } from './tipos';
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
  guardar: [datos: DatosNuevoPermiso];
}>();

const form = reactive({
  codigo: '',
  modulo: '',
  accion: '',
  nombre: '',
  descripcion: '',
});

function limpiarFormulario() {
  form.codigo = '';
  form.modulo = '';
  form.accion = '';
  form.nombre = '';
  form.descripcion = '';
}

function guardar() {
  emit('guardar', {
    codigo: form.codigo,
    modulo: form.modulo,
    accion: form.accion,
    nombre: form.nombre,
    descripcion: form.descripcion,
  });
}

function cerrar() {
  cerrarModal('modalCrearPermiso');
}

// Limpia los campos cada vez que se abre el modal, para que no arrastre
// los datos del permiso creado en la apertura anterior.
let elementoModal: HTMLElement | null = null;
onMounted(() => {
  elementoModal = document.getElementById('modalCrearPermiso');
  elementoModal?.addEventListener('show.bs.modal', limpiarFormulario);
});
onUnmounted(() => {
  elementoModal?.removeEventListener('show.bs.modal', limpiarFormulario);
});

defineExpose({ cerrar });
</script>

<template>
  <ModalBase
    id="modalCrearPermiso"
    icono="bi-key"
    titulo="Crear Nuevo Permiso"
    texto-guardar="Guardar Permiso"
    :error="error"
    :guardando="guardando"
    @guardar="guardar"
  >
    <div class="mb-3">
      <label class="etiqueta-campo form-label">Código <span class="text-danger">*</span></label>
      <input v-model="form.codigo" type="text" class="form-control" placeholder="ej: usuarios.crear" />
    </div>

    <div class="row g-2">
      <div class="col-6 mb-3">
        <label class="etiqueta-campo form-label">Módulo <span class="text-danger">*</span></label>
        <input v-model="form.modulo" type="text" class="form-control" placeholder="ej: usuarios" />
      </div>
      <div class="col-6 mb-3">
        <label class="etiqueta-campo form-label">Acción <span class="text-danger">*</span></label>
        <input v-model="form.accion" type="text" class="form-control" placeholder="ej: crear" />
      </div>
    </div>

    <div class="mb-3">
      <label class="etiqueta-campo form-label">Nombre <span class="text-danger">*</span></label>
      <input v-model="form.nombre" type="text" class="form-control" placeholder="ej: Crear Usuarios" />
    </div>

    <div class="mb-3">
      <label class="etiqueta-campo form-label">Descripción</label>
      <textarea
        v-model="form.descripcion"
        class="form-control"
        rows="3"
        placeholder="Describe brevemente qué permite hacer este permiso"
      ></textarea>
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
