<script setup lang="ts">
import { reactive, watch } from 'vue';
import ModalBase from '@/components/modales/ModalBase.vue';
import { cerrarModal } from '@/utils/modal';
import type { DatosEdicionDescuentoInscripcion, DescuentoInscripcion } from './tipos';

const props = withDefaults(
  defineProps<{
    descuento: DescuentoInscripcion | null;
    guardando?: boolean;
    error?: string | null;
  }>(),
  {
    guardando: false,
    error: null,
  },
);

const emit = defineEmits<{
  guardar: [datos: DatosEdicionDescuentoInscripcion];
}>();

const form = reactive({
  fechaLimite: null as string | null,
  montoDescuento: 0 as number,
  motivo: '',
});

// El descuento ya configurado llega por prop (se rellena al abrir, igual que
// EditarPrecioInscripcion.vue); el motivo siempre inicia vacío.
watch(
  () => props.descuento,
  (descuento) => {
    form.fechaLimite = descuento?.fecha_limite ?? null;
    form.montoDescuento = descuento?.monto_descuento ?? 0;
    form.motivo = '';
  },
  { immediate: true },
);

function puedeGuardar(): boolean {
  return Number(form.montoDescuento) >= 0 && form.motivo.trim().length > 0;
}

function guardar() {
  if (!puedeGuardar()) return;
  emit('guardar', {
    fecha_limite: form.fechaLimite || null,
    monto_descuento: Number(form.montoDescuento),
    motivo: form.motivo.trim(),
  });
}

function cerrar() {
  cerrarModal('modalEditarDescuentoInscripcion');
}

defineExpose({ cerrar });
</script>

<template>
  <ModalBase
    id="modalEditarDescuentoInscripcion"
    icono="bi-pencil-square"
    titulo="Editar Descuento por Pronto Pago"
    texto-guardar="Guardar Cambios"
    :error="error"
    :guardando="guardando"
    :deshabilitar-guardar="!puedeGuardar()"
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

    <div class="mb-3">
      <label class="etiqueta-campo form-label">Motivo del cambio <span class="text-danger">*</span></label>
      <!-- Campos señuelo para engañar al autocompletado del navegador -->
      <input
        type="text"
        name="falsausernameremembered"
        style="width: 0; height: 0; position: absolute; opacity: 0; overflow: hidden; z-index: -1"
        tabindex="-1"
      />
      <input
        type="password"
        name="falsapasswordremembered"
        style="width: 0; height: 0; position: absolute; opacity: 0; overflow: hidden; z-index: -1"
        tabindex="-1"
      />
      <textarea
        v-model="form.motivo"
        class="form-control"
        rows="2"
        maxlength="500"
        placeholder="Ej. se amplía el plazo de pronto pago"
        autocomplete="off"
        autocorrect="off"
        autocapitalize="off"
        spellcheck="false"
        data-form-type="other"
        data-lpignore="true"
        data-1p-ignore
      ></textarea>
      <div class="form-text">Este descuento ya estaba configurado; queda registro de este cambio en el historial.</div>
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
