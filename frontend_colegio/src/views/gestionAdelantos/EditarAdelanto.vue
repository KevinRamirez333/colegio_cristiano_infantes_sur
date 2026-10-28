<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive, watch } from 'vue';
import ModalBase from '@/components/modales/ModalBase.vue';
import EvitarAutoCompletado from '@/components/camposInformacion/EvitarAutoCompletado.vue';
import type { Adelanto, DatosEdicionAdelanto } from './tipos';
import { cerrarModal } from '@/utils/modal';
import { formatearFecha } from '@/utils/formatearFecha';

const props = withDefaults(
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
  guardar: [datos: DatosEdicionAdelanto];
}>();

// Solo se editan el monto y la razón del adelanto. El empleado y la fecha se muestran pero no
// cambian: si el empleado está mal se anula el adelanto y se crea otro. Todo cambio exige el
// motivo (motivoBitacora), que queda registrado en la bitácora.
const form = reactive({
  montoTotal: null as number | null,
  motivo: '',
  motivoBitacora: '',
});

const nombreEmpleado = computed(() =>
  props.adelanto ? `${props.adelanto.nombre} ${props.adelanto.apellido}` : '',
);

function cargarFormulario(adelanto: Adelanto | null) {
  form.montoTotal = adelanto ? Number(adelanto.monto_total) : null;
  form.motivo = adelanto?.motivo ?? '';
  form.motivoBitacora = '';
}

// Precarga el formulario cada vez que se selecciona un adelanto distinto para editar.
watch(() => props.adelanto, cargarFormulario, { immediate: true });

// Si se reabre el modal para el mismo adelanto (misma referencia, el watch de arriba
// no se dispara), se vuelve a cargar desde props.adelanto para descartar cualquier
// cambio sin guardar de una apertura anterior.
function recargarAlAbrir() {
  cargarFormulario(props.adelanto);
}
let elementoModal: HTMLElement | null = null;
onMounted(() => {
  elementoModal = document.getElementById('modalEditarAdelanto');
  elementoModal?.addEventListener('show.bs.modal', recargarAlAbrir);
});
onUnmounted(() => {
  elementoModal?.removeEventListener('show.bs.modal', recargarAlAbrir);
});

function guardar() {
  if (!props.adelanto || !form.motivoBitacora.trim()) {
    return;
  }
  emit('guardar', {
    id_adelanto: props.adelanto.id_adelanto,
    monto_total: form.montoTotal,
    motivo: form.motivo.trim(),
    motivo_bitacora: form.motivoBitacora.trim(),
  });
}

function cerrar() {
  cerrarModal('modalEditarAdelanto');
}

defineExpose({ cerrar });
</script>

<template>
  <ModalBase
    id="modalEditarAdelanto"
    icono="bi-pencil-square"
    titulo="Editar Adelanto"
    texto-guardar="Guardar Cambios"
    :error="error"
    :guardando="guardando"
    :deshabilitar-guardar="!form.motivoBitacora.trim()"
    @guardar="guardar"
  >
    <EvitarAutoCompletado />

    <div class="row g-2">
      <div class="col-md-8 mb-3">
        <label class="etiqueta-campo form-label">Empleado</label>
        <p class="form-control-plaintext fw-semibold text-dark mb-0">{{ nombreEmpleado }}</p>
      </div>
      <div class="col-md-4 mb-3">
        <label class="etiqueta-campo form-label">Fecha</label>
        <p class="form-control-plaintext fw-semibold text-dark mb-0">
          {{ adelanto ? formatearFecha(String(adelanto.fecha)) : '' }}
        </p>
      </div>
    </div>

    <div class="mb-3">
      <label class="etiqueta-campo form-label">Monto <span class="text-danger">*</span></label>
      <input
        v-model.number="form.montoTotal"
        type="number"
        min="0.01"
        step="0.01"
        class="form-control"
        placeholder="ej: 1000"
      />
    </div>

    <div class="mb-3">
      <label class="etiqueta-campo form-label">Razón del adelanto <span class="text-danger">*</span></label>
      <textarea
        v-model="form.motivo"
        class="form-control"
        rows="2"
        maxlength="255"
        placeholder="ej: gastos médicos del empleado"
        autocomplete="off"
      ></textarea>
    </div>

    <div class="mb-3">
      <label class="etiqueta-campo form-label">Motivo del cambio <span class="text-danger">*</span></label>
      <input
        v-model="form.motivoBitacora"
        type="text"
        class="form-control"
        maxlength="500"
        placeholder="ej: el monto se digitó mal"
        autocomplete="off"
      />
      <div class="form-text">
        Obligatorio para guardar. Queda registro de este motivo, del monto anterior y de quién hizo el cambio.
      </div>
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
