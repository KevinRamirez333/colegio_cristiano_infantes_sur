<script setup lang="ts">
import { onMounted, onUnmounted, reactive, watch } from 'vue';
import ModalBase from '@/components/modales/ModalBase.vue';
import type { DatosEdicionEditorial, Editorial } from './tipos';
import { cerrarModal } from '@/utils/modal';

const props = withDefaults(
  defineProps<{
    editorial: Editorial | null;
    guardando?: boolean;
    error?: string | null;
  }>(),
  {
    guardando: false,
    error: null,
  },
);

const emit = defineEmits<{
  guardar: [datos: DatosEdicionEditorial];
}>();

const form = reactive({
  nombre: '',
});

function cargarFormulario(editorial: Editorial | null) {
  form.nombre = editorial?.nombre ?? '';
}

// Precarga el formulario cada vez que se selecciona una editorial distinta para editar.
watch(() => props.editorial, cargarFormulario, { immediate: true });

// Si se reabre el modal para la misma editorial (misma referencia, el watch de arriba
// no se dispara), se vuelve a cargar desde props.editorial para descartar cualquier
// cambio sin guardar de una apertura anterior.
function recargarAlAbrir() {
  cargarFormulario(props.editorial);
}
let elementoModal: HTMLElement | null = null;
onMounted(() => {
  elementoModal = document.getElementById('modalEditarEditorial');
  elementoModal?.addEventListener('show.bs.modal', recargarAlAbrir);
});
onUnmounted(() => {
  elementoModal?.removeEventListener('show.bs.modal', recargarAlAbrir);
});

function guardar() {
  if (!props.editorial) {
    return;
  }
  emit('guardar', {
    id_editorial: props.editorial.id_editorial,
    nombre: form.nombre,
  });
}

function cerrar() {
  cerrarModal('modalEditarEditorial');
}

defineExpose({ cerrar });
</script>

<template>
  <ModalBase
    id="modalEditarEditorial"
    icono="bi-pencil-square"
    titulo="Editar Editorial"
    texto-guardar="Guardar Cambios"
    :error="error"
    :guardando="guardando"
    @guardar="guardar"
  >
    <div class="mb-3">
      <label class="etiqueta-campo form-label">Nombre <span class="text-danger">*</span></label>
      <input v-model="form.nombre" type="text" class="form-control" maxlength="100" placeholder="ej: Santillana" />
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
