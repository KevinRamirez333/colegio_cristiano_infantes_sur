<script setup lang="ts">
import { onMounted, onUnmounted, reactive, watch } from 'vue';
import ModalBase from '@/components/modales/ModalBase.vue';
import type { DatosEdicionPermiso, Permiso } from './tipos';
import { cerrarModal } from '@/utils/modal';

const props = withDefaults(
  defineProps<{
    permiso: Permiso | null;
    guardando?: boolean;
    error?: string | null;
  }>(),
  {
    guardando: false,
    error: null,
  },
);

const emit = defineEmits<{
  guardar: [datos: DatosEdicionPermiso];
}>();

const form = reactive({
  modulo: '',
  accion: '',
  nombre: '',
  descripcion: '',
});

function cargarFormulario(permiso: Permiso | null) {
  form.modulo = permiso?.modulo ?? '';
  form.accion = permiso?.accion ?? '';
  form.nombre = permiso?.nombre ?? '';
  form.descripcion = permiso?.descripcion ?? '';
}

// Precarga el formulario cada vez que se selecciona un permiso distinto para editar.
watch(() => props.permiso, cargarFormulario, { immediate: true });

// Si se reabre el modal para el mismo permiso (misma referencia, el watch de arriba
// no se dispara), se vuelve a cargar desde props.permiso para descartar cualquier
// cambio sin guardar de una apertura anterior.
function recargarAlAbrir() {
  cargarFormulario(props.permiso);
}
let elementoModal: HTMLElement | null = null;
onMounted(() => {
  elementoModal = document.getElementById('modalEditarPermiso');
  elementoModal?.addEventListener('show.bs.modal', recargarAlAbrir);
});
onUnmounted(() => {
  elementoModal?.removeEventListener('show.bs.modal', recargarAlAbrir);
});

function guardar() {
  if (!props.permiso) {
    return;
  }
  emit('guardar', {
    id_permiso: props.permiso.id_permiso,
    modulo: form.modulo,
    accion: form.accion,
    nombre: form.nombre,
    descripcion: form.descripcion,
  });
}

function cerrar() {
  cerrarModal('modalEditarPermiso');
}

defineExpose({ cerrar });
</script>

<template>
  <ModalBase
    id="modalEditarPermiso"
    icono="bi-pencil-square"
    titulo="Editar Permiso"
    texto-guardar="Guardar Cambios"
    :error="error"
    :guardando="guardando"
    @guardar="guardar"
  >
    <div class="mb-3">
      <label class="etiqueta-campo form-label">Código</label>
      <input :value="permiso?.codigo" type="text" class="form-control" disabled />
    </div>

    <div class="row g-2">
      <div class="col-6 mb-3">
        <label class="etiqueta-campo form-label">Módulo <span class="text-danger">*</span></label>
        <input v-model="form.modulo" type="text" class="form-control" placeholder="ej: usuarios" disabled />
      </div>
      <div class="col-6 mb-3">
        <label class="etiqueta-campo form-label">Acción <span class="text-danger">*</span></label>
        <input v-model="form.accion" type="text" class="form-control" placeholder="ej: crear" disabled />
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
