<script setup lang="ts">
import { onMounted, onUnmounted, reactive } from 'vue';
import ModalBase from '@/components/modales/ModalBase.vue';
import type { CicloEscolar, DatosAnulacionCicloEscolar } from './tipos';
import { cerrarModal } from '@/utils/modal';

withDefaults(
  defineProps<{
    ciclo: CicloEscolar | null;
    guardando?: boolean;
    error?: string | null;
  }>(),
  {
    guardando: false,
    error: null,
  },
);

const emit = defineEmits<{
  confirmar: [datos: DatosAnulacionCicloEscolar];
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
  cerrarModal('modalAnularCicloEscolar');
}

// Limpia el motivo cada vez que se abre el modal, para que no arrastre el de la
// última anulación (mismo criterio que AnularAdelanto.vue).
let elementoModal: HTMLElement | null = null;
onMounted(() => {
  elementoModal = document.getElementById('modalAnularCicloEscolar');
  elementoModal?.addEventListener('show.bs.modal', limpiarFormulario);
});
onUnmounted(() => {
  elementoModal?.removeEventListener('show.bs.modal', limpiarFormulario);
});

defineExpose({ cerrar });
</script>

<template>
  <ModalBase
    id="modalAnularCicloEscolar"
    icono="bi-exclamation-triangle"
    titulo="Anular Ciclo Escolar"
    texto-guardar="Anular Ciclo"
    texto-guardando="Anulando…"
    :error="error"
    :guardando="guardando"
    :deshabilitar-guardar="!form.motivo.trim()"
    @guardar="confirmar"
  >
    <p v-if="ciclo" class="mb-3">
      ¿Confirmas anular el ciclo escolar <strong>{{ ciclo.anio }}</strong
      >? Esta acción no se puede deshacer: un ciclo anulado no se puede reactivar y habrá que crear
      otro. Solo se puede anular si no tiene información vigente (pagos, egresos, planillas,
      inscripciones, etc.); si la tiene, primero anula esos registros desde su módulo.
    </p>

    <div class="mb-0">
      <label class="etiqueta-campo form-label">Motivo de la anulación <span class="text-danger">*</span></label>
      <textarea
        v-model="form.motivo"
        class="form-control"
        rows="2"
        maxlength="500"
        placeholder="Ej. creado por error tipográfico en el año"
        autocomplete="off"
      ></textarea>
      <div class="form-text">Queda registro de este motivo y quién anuló el ciclo.</div>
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
