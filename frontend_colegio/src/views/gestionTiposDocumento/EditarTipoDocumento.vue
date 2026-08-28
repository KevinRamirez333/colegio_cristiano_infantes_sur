<script setup lang="ts">
import { onMounted, onUnmounted, reactive, watch } from 'vue';
import ModalBase from '@/components/modales/ModalBase.vue';
import type { TipoDocumento, DatosEdicionTipoDocumento } from './tipos';
import { cerrarModal } from '@/utils/modal';

const props = withDefaults(
  defineProps<{
    tipoDocumento: TipoDocumento | null;
    guardando?: boolean;
    error?: string | null;
  }>(),
  {
    guardando: false,
    error: null,
  },
);

const emit = defineEmits<{
  guardar: [datos: DatosEdicionTipoDocumento];
}>();

const form = reactive({
  nombre: '',
  descripcion: '',
});

function cargarFormulario(tipoDocumento: TipoDocumento | null) {
  form.nombre = tipoDocumento?.nombre ?? '';
  form.descripcion = tipoDocumento?.descripcion ?? '';
}

// Precarga el formulario cada vez que se selecciona un tipo de documento distinto para editar.
watch(() => props.tipoDocumento, cargarFormulario, { immediate: true });

// Si se reabre el modal para el mismo tipo de documento (misma referencia, el watch de arriba
// no se dispara), se vuelve a cargar desde props.tipoDocumento para descartar cualquier
// cambio sin guardar de una apertura anterior.
function recargarAlAbrir() {
  cargarFormulario(props.tipoDocumento);
}
let elementoModal: HTMLElement | null = null;
onMounted(() => {
  elementoModal = document.getElementById('modalEditarTipoDocumento');
  elementoModal?.addEventListener('show.bs.modal', recargarAlAbrir);
});
onUnmounted(() => {
  elementoModal?.removeEventListener('show.bs.modal', recargarAlAbrir);
});

function guardar() {
  if (!props.tipoDocumento) {
    return;
  }
  emit('guardar', {
    id_tipo_documento: props.tipoDocumento.id_tipo_documento,
    nombre: form.nombre,
    descripcion: form.descripcion,
  });
}

function cerrar() {
  cerrarModal('modalEditarTipoDocumento');
}

defineExpose({ cerrar });
</script>

<template>
  <ModalBase
    id="modalEditarTipoDocumento"
    icono="bi-pencil-square"
    titulo="Editar Tipo de Documento"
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
