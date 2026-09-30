<script setup lang="ts">
import { onMounted, onUnmounted, reactive } from 'vue';
import ModalBase from '@/components/modales/ModalBase.vue';
import type { Adelanto, DatosAnulacionAdelanto } from './tipos';
import { cerrarModal } from '@/utils/modal';

withDefaults(
  defineProps<{
    adelanto: Adelanto | null;
    guardando?: boolean;
    error?: string | null;
  }>(),
  {
    guardando: false,
    error: null,
  },
);

const emit = defineEmits<{
  confirmar: [datos: DatosAnulacionAdelanto];
}>();

const form = reactive({
  motivo: '',
});

function limpiarFormulario() {
  form.motivo = '';
}

function confirmar() {
  if (!form.motivo.trim()) return;
  emit('confirmar', { motivo: form.motivo.trim() });
}

function cerrar() {
  cerrarModal('modalAnularAdelanto');
}

// Limpia el motivo cada vez que se abre el modal, para que no arrastre el de la
// última anulación (mismo criterio que CrearActividad.vue).
let elementoModal: HTMLElement | null = null;
onMounted(() => {
  elementoModal = document.getElementById('modalAnularAdelanto');
  elementoModal?.addEventListener('show.bs.modal', limpiarFormulario);
});
onUnmounted(() => {
  elementoModal?.removeEventListener('show.bs.modal', limpiarFormulario);
});

defineExpose({ cerrar });
</script>

<template>
  <ModalBase
    id="modalAnularAdelanto"
    icono="bi-exclamation-triangle"
    titulo="Anular Adelanto"
    texto-guardar="Anular Adelanto"
    texto-guardando="Anulando…"
    :error="error"
    :guardando="guardando"
    :deshabilitar-guardar="!form.motivo.trim()"
    @guardar="confirmar"
  >
    <p v-if="adelanto" class="mb-3">
      ¿Confirmas anular el adelanto de
      <strong>Q{{ Number(adelanto.monto_total).toFixed(2) }}</strong>
      de <strong>{{ adelanto.nombre }} {{ adelanto.apellido }}</strong>? Esta acción no se puede
      deshacer. Si todavía tiene saldo pendiente
      (Q{{ Number(adelanto.saldo_pendiente).toFixed(2) }}), dejará de descontarse en las próximas
      planillas.
    </p>

    <div class="mb-0">
      <label class="etiqueta-campo form-label">Motivo de la anulación <span class="text-danger">*</span></label>
      <textarea
        v-model="form.motivo"
        class="form-control"
        rows="2"
        maxlength="500"
        placeholder="Ej. el empleado ya no lo necesita"
        autocomplete="off"
      ></textarea>
      <div class="form-text">Queda registro de este motivo y quién anuló el adelanto.</div>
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
