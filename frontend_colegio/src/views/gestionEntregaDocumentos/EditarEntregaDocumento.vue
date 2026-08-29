<script setup lang="ts">
import { onMounted, onUnmounted, reactive, watch } from 'vue';
import ModalBase from '@/components/modales/ModalBase.vue';
import type { EntregaDocumento } from './tipos';
import { cerrarModal } from '@/utils/modal';

const props = withDefaults(
  defineProps<{
    entrega: EntregaDocumento | null;
    nombreTipoDocumento: string;
    nombreEncargado: string;
    nombreEmpleado: string;
    guardando?: boolean;
    error?: string | null;
  }>(),
  {
    guardando: false,
    error: null,
  },
);

const emit = defineEmits<{
  guardar: [datos: { id_entrega: number; estado: EntregaDocumento['estado']; fecha_entrega: string }];
}>();

const form = reactive({
  estado: 'pendiente' as EntregaDocumento['estado'],
  fecha_entrega: '',
});

function cargarFormulario(entrega: EntregaDocumento | null) {
  form.estado = entrega?.estado ?? 'pendiente';
  form.fecha_entrega = entrega?.fecha_entrega?.slice(0, 10) ?? '';
}

// Precarga el formulario cada vez que se selecciona una entrega distinta para editar.
watch(() => props.entrega, cargarFormulario, { immediate: true });

// Si se reabre el modal para la misma entrega (misma referencia, el watch de arriba
// no se dispara), se vuelve a cargar desde props.entrega para descartar cualquier
// cambio sin guardar de una apertura anterior.
function recargarAlAbrir() {
  cargarFormulario(props.entrega);
}
let elementoModal: HTMLElement | null = null;
onMounted(() => {
  elementoModal = document.getElementById('modalEditarEntregaDocumento');
  elementoModal?.addEventListener('show.bs.modal', recargarAlAbrir);
});
onUnmounted(() => {
  elementoModal?.removeEventListener('show.bs.modal', recargarAlAbrir);
});

function guardar() {
  if (!props.entrega) {
    return;
  }
  emit('guardar', {
    id_entrega: props.entrega.id_entrega,
    estado: form.estado,
    fecha_entrega: form.fecha_entrega,
  });
}

function cerrar() {
  cerrarModal('modalEditarEntregaDocumento');
}

defineExpose({ cerrar });
</script>

<template>
  <ModalBase
    id="modalEditarEntregaDocumento"
    icono="bi-pencil-square"
    titulo="Editar Entrega de Documento"
    texto-guardar="Guardar Cambios"
    :error="error"
    :guardando="guardando"
    @guardar="guardar"
  >
    <div class="mb-3">
      <label class="etiqueta-campo form-label">Alumno</label>
      <p class="form-control-plaintext fw-semibold text-dark mb-0">
        {{ entrega?.nombre }} {{ entrega?.apellido }}
      </p>
    </div>

    <div class="mb-3">
      <label class="etiqueta-campo form-label">Documento</label>
      <p class="form-control-plaintext fw-semibold text-dark mb-0">{{ nombreTipoDocumento }}</p>
    </div>

    <div class="row">
      <div class="col-12 col-md-6 mb-3">
        <label class="etiqueta-campo form-label">Encargado (recibió)</label>
        <p class="form-control-plaintext fw-semibold text-dark mb-0">{{ nombreEncargado }}</p>
      </div>
      <div class="col-12 col-md-6 mb-3">
        <label class="etiqueta-campo form-label">Entregado por</label>
        <p class="form-control-plaintext fw-semibold text-dark mb-0">{{ nombreEmpleado }}</p>
      </div>
    </div>

    <div class="mb-3">
      <label class="etiqueta-campo form-label">Estado <span class="text-danger">*</span></label>
      <select v-model="form.estado" class="form-select">
        <option value="pendiente">Pendiente</option>
        <option value="entregado">Entregado</option>
        <option value="incompleto">Incompleto</option>
      </select>
    </div>

    <div class="mb-3">
      <label class="etiqueta-campo form-label">Fecha de Entrega</label>
      <input v-model="form.fecha_entrega" type="date" class="form-control" />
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
