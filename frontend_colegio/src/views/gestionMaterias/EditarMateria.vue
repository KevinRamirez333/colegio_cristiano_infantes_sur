<script setup lang="ts">
import { onMounted, onUnmounted, reactive, watch } from 'vue';
import ModalBase from '@/components/modales/ModalBase.vue';
import type { Materia, DatosEdicionMateria } from './tipos';
import { cerrarModal } from '@/utils/modal';

const props = withDefaults(
  defineProps<{
    materia: Materia | null;
    guardando?: boolean;
    error?: string | null;
  }>(),
  {
    guardando: false,
    error: null,
  },
);

const emit = defineEmits<{
  guardar: [datos: DatosEdicionMateria];
}>();

const form = reactive({
  nombre: '',
});

function cargarFormulario(materia: Materia | null) {
  form.nombre = materia?.nombre ?? '';
}

// Precarga el formulario cada vez que se selecciona una materia distinta para editar.
watch(() => props.materia, cargarFormulario, { immediate: true });

// Si se reabre el modal para la misma materia (misma referencia, el watch de arriba
// no se dispara), se vuelve a cargar desde props.materia para descartar cualquier
// cambio sin guardar de una apertura anterior.
function recargarAlAbrir() {
  cargarFormulario(props.materia);
}
let elementoModal: HTMLElement | null = null;
onMounted(() => {
  elementoModal = document.getElementById('modalEditarMateria');
  elementoModal?.addEventListener('show.bs.modal', recargarAlAbrir);
});
onUnmounted(() => {
  elementoModal?.removeEventListener('show.bs.modal', recargarAlAbrir);
});

function guardar() {
  if (!props.materia) {
    return;
  }
  emit('guardar', {
    id_materia: props.materia.id_materia,
    nombre: form.nombre,
  });
}

function cerrar() {
  cerrarModal('modalEditarMateria');
}

defineExpose({ cerrar });
</script>

<template>
  <ModalBase
    id="modalEditarMateria"
    icono="bi-pencil-square"
    titulo="Editar Materia"
    texto-guardar="Guardar Cambios"
    :error="error"
    :guardando="guardando"
    @guardar="guardar"
  >
    <div class="mb-3">
      <label class="etiqueta-campo form-label">Nombre <span class="text-danger">*</span></label>
      <input v-model="form.nombre" type="text" class="form-control" placeholder="ej: Matemática" />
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
