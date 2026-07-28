<script setup lang="ts">
import { onMounted, onUnmounted, reactive, watch } from 'vue';
import ModalBase from '@/components/modales/ModalBase.vue';
import type { DatosEdicionRol, Rol } from './tipos';
import { cerrarModal } from '@/utils/modal';

const props = withDefaults(
  defineProps<{
    rol: Rol | null;
    guardando?: boolean;
    error?: string | null;
  }>(),
  {
    guardando: false,
    error: null,
  },
);

const emit = defineEmits<{
  guardar: [datos: DatosEdicionRol];
}>();

const form = reactive({
  nombre: '',
  descripcion: '',
});

function cargarFormulario(rol: Rol | null) {
  form.nombre = rol?.nombre ?? '';
  form.descripcion = rol?.descripcion ?? '';
}

// Precarga el formulario cada vez que se selecciona un rol distinto para editar.
watch(() => props.rol, cargarFormulario, { immediate: true });

// Si se reabre el modal para el mismo rol (misma referencia, el watch de arriba
// no se dispara), se vuelve a cargar desde props.rol para descartar cualquier
// cambio sin guardar de una apertura anterior.
function recargarAlAbrir() {
  cargarFormulario(props.rol);
}
let elementoModal: HTMLElement | null = null;
onMounted(() => {
  elementoModal = document.getElementById('modalEditarRol');
  elementoModal?.addEventListener('show.bs.modal', recargarAlAbrir);
});
onUnmounted(() => {
  elementoModal?.removeEventListener('show.bs.modal', recargarAlAbrir);
});

function guardar() {
  if (!props.rol) {
    return;
  }
  emit('guardar', {
    id_rol: props.rol.id_rol,
    nombre: form.nombre,
    descripcion: form.descripcion,
  });
}

function cerrar() {
  cerrarModal('modalEditarRol');
}

defineExpose({ cerrar });
</script>

<template>
  <ModalBase
    id="modalEditarRol"
    icono="bi-pencil-square"
    titulo="Editar Rol"
    texto-guardar="Guardar Cambios"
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
