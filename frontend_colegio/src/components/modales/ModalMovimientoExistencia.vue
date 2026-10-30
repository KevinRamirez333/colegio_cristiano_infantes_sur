<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive } from 'vue';
import ModalBase from '@/components/modales/ModalBase.vue';
import EvitarAutoCompletado from '@/components/camposInformacion/EvitarAutoCompletado.vue';
import { cerrarModal } from '@/utils/modal';
import type { DatosMovimientoExistencia } from '@/components/modales/tiposModales';

// Modal reutilizable para ajustar el inventario con una entrada o una salida (existencias de
// uniformes y de libros). Solo captura el tipo, la cantidad y el motivo: quien lo usa escribe en
// el slot qué se está ajustando, recibe los datos en `guardar` y hace la llamada al backend. El
// motivo es siempre obligatorio porque queda en la bitácora.
const props = withDefaults(
  defineProps<{
    // Id del elemento .modal (ej. 'modalMovimientoExistenciaUniforme'): lo usa abrirModal().
    id: string;
    // Existencia actual del registro; permite mostrar cómo quedaría y bloquear salidas excesivas.
    existenciaActual: number | null;
    titulo?: string;
    guardando?: boolean;
    error?: string | null;
  }>(),
  {
    titulo: 'Movimiento de Existencias',
    guardando: false,
    error: null,
  },
);

const emit = defineEmits<{
  guardar: [datos: DatosMovimientoExistencia];
}>();

const form = reactive({
  tipo: 'entrada' as 'entrada' | 'salida',
  cantidad: null as number | null,
  motivo: '',
});

function limpiarFormulario() {
  form.tipo = 'entrada';
  form.cantidad = null;
  form.motivo = '';
}

const cantidadValida = computed(() => Number.isInteger(form.cantidad) && Number(form.cantidad) > 0);

const existenciaResultante = computed(() => {
  if (props.existenciaActual === null || !cantidadValida.value) return null;
  const cantidad = Number(form.cantidad);
  return form.tipo === 'entrada' ? props.existenciaActual + cantidad : props.existenciaActual - cantidad;
});

const salidaExcesiva = computed(() => existenciaResultante.value !== null && existenciaResultante.value < 0);

const puedeGuardar = computed(
  () => cantidadValida.value && !salidaExcesiva.value && form.motivo.trim().length > 0,
);

function guardar() {
  if (!puedeGuardar.value) return;
  emit('guardar', {
    tipo_movimiento: form.tipo,
    cantidad: Number(form.cantidad),
    motivo: form.motivo.trim(),
  });
}

function cerrar() {
  cerrarModal(props.id);
}

// Cada vez que se abre el modal arranca limpio, para no arrastrar el movimiento anterior.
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
    icono="bi-arrow-left-right"
    :titulo="titulo"
    texto-guardar="Registrar Movimiento"
    :error="error"
    :guardando="guardando"
    :deshabilitar-guardar="!puedeGuardar"
    @guardar="guardar"
  >
    <EvitarAutoCompletado />

    <slot />

    <div class="mb-3">
      <label class="etiqueta-campo form-label">Existencia actual</label>
      <input :value="existenciaActual ?? ''" type="text" class="form-control" disabled />
    </div>

    <div class="row">
      <div class="col-6 mb-3">
        <label class="etiqueta-campo form-label">Tipo de movimiento <span class="text-danger">*</span></label>
        <select v-model="form.tipo" class="form-select">
          <option value="entrada">Entrada</option>
          <option value="salida">Salida</option>
        </select>
      </div>
      <div class="col-6 mb-3">
        <label class="etiqueta-campo form-label">Cantidad <span class="text-danger">*</span></label>
        <input v-model.number="form.cantidad" type="number" class="form-control" min="1" step="1" placeholder="0" />
      </div>
    </div>

    <div v-if="salidaExcesiva" class="text-danger small mb-3">
      No se pueden sacar {{ form.cantidad }}: solo hay {{ existenciaActual }} en existencia.
    </div>
    <div v-else-if="existenciaResultante !== null" class="form-text mb-3">
      La existencia quedará en <strong>{{ existenciaResultante }}</strong>.
    </div>

    <div class="mb-0">
      <label class="etiqueta-campo form-label">Motivo del movimiento <span class="text-danger">*</span></label>
      <textarea
        v-model="form.motivo"
        class="form-control"
        rows="2"
        maxlength="500"
        placeholder="Ej. llegó un pedido del proveedor / conteo físico del inventario"
        autocomplete="off"
      ></textarea>
      <div class="form-text">Queda registro de este motivo y de quién hizo el movimiento.</div>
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

.form-control:focus,
.form-select:focus {
  border-color: var(--bs-primary);
  box-shadow: 0 0 0 0.25rem rgba(var(--bs-primary-rgb), 0.15);
}
</style>
