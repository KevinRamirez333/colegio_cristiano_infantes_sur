<script setup lang="ts">
import { onMounted, onUnmounted, reactive } from 'vue';
import ModalBase from '@/components/modales/ModalBase.vue';
import { cerrarModal } from '@/utils/modal';

// Modal reutilizable para anular un registro pidiendo el motivo (pagos, adelantos, ciclos,
// etc.). Solo se encarga de capturar el motivo: quien lo usa escribe el mensaje de
// confirmación en el slot, recibe el motivo en el evento `confirmar` y hace la llamada al
// backend. Los datos de la anulación (usuario y fecha) los guarda el backend, no este modal.
const props = withDefaults(
  defineProps<{
    // Id del elemento .modal (ej. 'modalAnularPagoMensualidad'): lo usa abrirModal().
    id: string;
    titulo: string;
    textoAnular: string;
    guardando?: boolean;
    error?: string | null;
    placeholderMotivo?: string;
    // Texto de ayuda bajo el campo, ej. "Queda registro de este motivo y quién anuló el pago."
    ayudaMotivo?: string;
    // Permiten reutilizar el modal para otras acciones que también piden motivo (ej.
    // desactivar): por defecto conserva los textos de una anulación.
    etiquetaMotivo?: string;
    textoProcesando?: string;
    icono?: string;
  }>(),
  {
    guardando: false,
    error: null,
    placeholderMotivo: 'Ej. el comprobante se registró por error',
    ayudaMotivo: 'Queda registro de este motivo y de quién realizó la anulación.',
    etiquetaMotivo: 'Motivo de la anulación',
    textoProcesando: 'Anulando…',
    icono: 'bi-exclamation-triangle',
  },
);

const emit = defineEmits<{
  confirmar: [datos: { motivo: string }];
}>();

const formulario = reactive({
  motivo: '',
});

function limpiarFormulario() {
  formulario.motivo = '';
}

function confirmar() {
  if (!formulario.motivo.trim()) return;
  emit('confirmar', { motivo: formulario.motivo.trim() });
}

function cerrar() {
  cerrarModal(props.id);
}

// Limpia el motivo cada vez que se abre el modal, para que no arrastre el de la
// última anulación (mismo criterio que CrearActividad.vue).
let elementoModal: HTMLElement | null = null;
onMounted(() => {
  elementoModal = document.getElementById(props.id);
  elementoModal?.addEventListener('show.bs.modal', limpiarFormulario);
});
onUnmounted(() => {
  elementoModal?.removeEventListener('show.bs.modal', limpiarFormulario);
});

defineExpose({ cerrar });
</script>

<template>
  <ModalBase
    :id="id"
    :icono="icono"
    :titulo="titulo"
    :texto-guardar="textoAnular"
    :texto-guardando="textoProcesando"
    :error="error"
    :guardando="guardando"
    :deshabilitar-guardar="!formulario.motivo.trim()"
    @guardar="confirmar"
  >
    <div class="mb-3">
      <slot />
    </div>

    <div class="mb-0">
      <label class="etiqueta-campo form-label">{{ etiquetaMotivo }} <span class="text-danger">*</span></label>
      <textarea
        v-model="formulario.motivo"
        class="form-control"
        rows="2"
        maxlength="500"
        :placeholder="placeholderMotivo"
        autocomplete="off"
      ></textarea>
      <div class="form-text">{{ ayudaMotivo }}</div>
    </div>
  </ModalBase>
</template>

<style scoped>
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
