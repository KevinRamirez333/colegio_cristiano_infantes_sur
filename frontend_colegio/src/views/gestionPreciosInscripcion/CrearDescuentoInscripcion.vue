<script setup lang="ts">
import { onMounted, onUnmounted, reactive } from 'vue';
import ModalBase from '@/components/modales/ModalBase.vue';
import { cerrarModal } from '@/utils/modal';
import type { DatosNuevoDescuentoInscripcion } from './tipos';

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
  guardar: [datos: DatosNuevoDescuentoInscripcion];
}>();

const form = reactive({
  fechaLimite: null as string | null,
  montoDescuento: 0 as number,
});

function limpiarFormulario() {
  form.fechaLimite = null;
  form.montoDescuento = 0;
}

function guardar() {
  if (Number(form.montoDescuento) < 0) return;
  emit('guardar', { fecha_limite: form.fechaLimite || null, monto_descuento: Number(form.montoDescuento) });
}

function cerrar() {
  cerrarModal('modalCrearDescuentoInscripcion');
}

let elementoModal: HTMLElement | null = null;
onMounted(() => {
  elementoModal = document.getElementById('modalCrearDescuentoInscripcion');
  elementoModal?.addEventListener('show.bs.modal', limpiarFormulario);
});
onUnmounted(() => {
  elementoModal?.removeEventListener('show.bs.modal', limpiarFormulario);
});

defineExpose({ cerrar });
</script>

<template>
  <ModalBase
    id="modalCrearDescuentoInscripcion"
    icono="bi-percent"
    titulo="Crear Descuento por Pronto Pago"
    texto-guardar="Guardar Descuento"
    :error="error"
    :guardando="guardando"
    :deshabilitar-guardar="Number(form.montoDescuento) < 0"
    @guardar="guardar"
  >
    <p class="text-secondary small">
      Este descuento aplica a TODO el ciclo escolar seleccionado (no es por grado): si un pago de
      inscripción se registra con fecha igual o anterior a la fecha límite, se resta este monto a cada
      alumno del recibo.
    </p>

    <div class="mb-3">
      <label class="etiqueta-campo form-label">Fecha límite</label>
      <input v-model="form.fechaLimite" type="date" class="form-control" />
      <div class="form-text">Déjala vacía para no aplicar descuento en este ciclo.</div>
    </div>

    <div class="mb-3">
      <label class="etiqueta-campo form-label">Monto del descuento (Q)</label>
      <input v-model.number="form.montoDescuento" type="number" min="0" step="0.01" class="form-control" />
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
