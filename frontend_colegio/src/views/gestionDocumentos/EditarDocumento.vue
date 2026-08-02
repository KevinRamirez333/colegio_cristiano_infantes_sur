<script setup lang="ts">
import { onMounted, onUnmounted, reactive, watch } from 'vue';
import ModalBase from '@/components/modales/ModalBase.vue';
import type { Documento, DatosEdicionDocumento } from './tipos';
import { cerrarModal } from '@/utils/modal';

const props = withDefaults(
  defineProps<{
    documento: Documento | null;
    guardando?: boolean;
    error?: string | null;
  }>(),
  {
    guardando: false,
    error: null,
  },
);

const emit = defineEmits<{
  guardar: [datos: DatosEdicionDocumento];
}>();

const form = reactive({
  nombre: '',
  descripcion: '',
});

function cargarFormulario(documento: Documento | null) {
  form.nombre = documento?.nombre ?? '';
  form.descripcion = documento?.descripcion ?? '';
}

// Precarga el formulario cada vez que se selecciona un documento distinto para editar.
watch(() => props.documento, cargarFormulario, { immediate: true });

// Si se reabre el modal para el mismo documento (misma referencia, el watch de arriba
// no se dispara), se vuelve a cargar desde props.documento para descartar cualquier
// cambio sin guardar de una apertura anterior.
function recargarAlAbrir() {
  cargarFormulario(props.documento);
}
let elementoModal: HTMLElement | null = null;
onMounted(() => {
  elementoModal = document.getElementById('modalEditarDocumento');
  elementoModal?.addEventListener('show.bs.modal', recargarAlAbrir);
});
onUnmounted(() => {
  elementoModal?.removeEventListener('show.bs.modal', recargarAlAbrir);
});

function guardar() {
  if (!props.documento) {
    return;
  }
  emit('guardar', {
    id_documento: props.documento.id_documento,
    nombre: form.nombre,
    descripcion: form.descripcion,
  });
}

function cerrar() {
  cerrarModal('modalEditarDocumento');
}

defineExpose({ cerrar });
</script>

<template>
  <ModalBase
    id="modalEditarDocumento"
    icono="bi-pencil-square"
    titulo="Editar Documento"
    texto-guardar="Guardar Cambios"
    :error="error"
    :guardando="guardando"
    @guardar="guardar"
  >
    <div class="mb-3">
      <label class="etiqueta-campo form-label">Nombre <span class="text-danger">*</span></label>
      <input v-model="form.nombre" type="text" class="form-control" placeholder="ej: Partida de nacimiento" />
    </div>

    <div class="mb-3">
      <label class="etiqueta-campo form-label">Descripción</label>
      <textarea v-model="form.descripcion" class="form-control" rows="2" placeholder="Descripción (opcional)"></textarea>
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
