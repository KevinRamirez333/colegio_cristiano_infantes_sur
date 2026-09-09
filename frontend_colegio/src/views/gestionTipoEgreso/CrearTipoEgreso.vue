<script setup lang="ts">
import { onMounted, onUnmounted, reactive } from 'vue';
import ModalBase from '@/components/modales/ModalBase.vue';
import type { DatosNuevoTipoEgreso } from './tipos';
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
  guardar: [datos: DatosNuevoTipoEgreso];
}>();

const form = reactive({
  nombre: '',
});

function limpiarFormulario() {
  form.nombre = '';
}

function guardar() {
  emit('guardar', {
    nombre: form.nombre,
  });
}

function cerrar() {
  cerrarModal('modalCrearTipoEgreso');
}

// Limpia los campos cada vez que se abre el modal, para que no arrastre
// los datos del tipo de egreso creado en la apertura anterior.
let elementoModal: HTMLElement | null = null;
onMounted(() => {
  elementoModal = document.getElementById('modalCrearTipoEgreso');
  elementoModal?.addEventListener('show.bs.modal', limpiarFormulario);
});
onUnmounted(() => {
  elementoModal?.removeEventListener('show.bs.modal', limpiarFormulario);
});

defineExpose({ cerrar });
</script>

<template>
  <ModalBase
    id="modalCrearTipoEgreso"
    icono="bi-tags"
    titulo="Crear Nuevo Tipo de Egreso"
    texto-guardar="Guardar Tipo de Egreso"
    :error="error"
    :guardando="guardando"
    @guardar="guardar"
  >
    <div class="mb-3">
      <label class="etiqueta-campo form-label">Nombre <span class="text-danger">*</span></label>
      <input v-model="form.nombre" type="text" class="form-control" placeholder="ej: Servicios básicos" />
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
