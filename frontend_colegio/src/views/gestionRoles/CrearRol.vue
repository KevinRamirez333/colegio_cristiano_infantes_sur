<script setup lang="ts">
import { onMounted, onUnmounted, reactive } from 'vue';
import ModalBase from '@/components/modales/ModalBase.vue';
import type { DatosNuevoRol } from './tipos';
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
  guardar: [datos: DatosNuevoRol];
}>();

const form = reactive({
  nombre: '',
  descripcion: '',
});

function limpiarFormulario() {
  form.nombre = '';
  form.descripcion = '';
}

function guardar() {
  emit('guardar', {
    nombre: form.nombre,
    descripcion: form.descripcion,
  });
}

function cerrar() {
  cerrarModal('modalCrearRol');
}

// Limpia los campos cada vez que se abre el modal, para que no arrastre
// los datos del rol creado en la apertura anterior.
let elementoModal: HTMLElement | null = null;
onMounted(() => {
  elementoModal = document.getElementById('modalCrearRol');
  elementoModal?.addEventListener('show.bs.modal', limpiarFormulario);
});
onUnmounted(() => {
  elementoModal?.removeEventListener('show.bs.modal', limpiarFormulario);
});

defineExpose({ cerrar });
</script>

<template>
  <ModalBase
    id="modalCrearRol"
    icono="bi-shield-plus"
    titulo="Crear Nuevo Rol"
    texto-guardar="Guardar Rol"
    :error="error"
    :guardando="guardando"
    @guardar="guardar"
  >
    <div class="mb-3">
      <label class="etiqueta-campo form-label">Nombre <span class="text-danger">*</span></label>
      <input v-model="form.nombre" type="text" class="form-control" placeholder="ej: Administrador" />
    </div>

    <div class="mb-3">
      <label class="etiqueta-campo form-label">Descripción <span class="text-danger">*</span></label>
      <textarea
        v-model="form.descripcion"
        class="form-control"
        rows="3"
        placeholder="Describe brevemente las responsabilidades de este rol"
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
