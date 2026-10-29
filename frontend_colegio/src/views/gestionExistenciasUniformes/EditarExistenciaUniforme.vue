<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive, watch } from 'vue';
import ModalBase from '@/components/modales/ModalBase.vue';
import type { DatosEdicionExistencia, ExistenciaUniforme } from './tipos';
import { cerrarModal } from '@/utils/modal';

const props = withDefaults(
  defineProps<{
    existencia: ExistenciaUniforme | null;
    guardando?: boolean;
    error?: string | null;
  }>(),
  {
    guardando: false,
    error: null,
  },
);

const emit = defineEmits<{
  guardar: [datos: DatosEdicionExistencia];
}>();

const form = reactive({
  existencias: null as number | null,
  motivoCambio: '',
});

// El motivo solo se pide si la cantidad cambió: es un ajuste de inventario.
const cantidadCambio = computed(
  () => props.existencia !== null && Number(form.existencias ?? 0) !== Number(props.existencia.existencias),
);

function cargarFormulario(existencia: ExistenciaUniforme | null) {
  form.existencias = existencia?.existencias ?? null;
  form.motivoCambio = '';
}

// Precarga el formulario cada vez que se selecciona una fila distinta para editar.
watch(() => props.existencia, cargarFormulario, { immediate: true });

// Si se reabre el modal para la misma fila (misma referencia, el watch de arriba
// no se dispara), se vuelve a cargar desde props.existencia para descartar cualquier
// cambio sin guardar de una apertura anterior.
function recargarAlAbrir() {
  cargarFormulario(props.existencia);
}
let elementoModal: HTMLElement | null = null;
onMounted(() => {
  elementoModal = document.getElementById('modalEditarExistenciaUniforme');
  elementoModal?.addEventListener('show.bs.modal', recargarAlAbrir);
});
onUnmounted(() => {
  elementoModal?.removeEventListener('show.bs.modal', recargarAlAbrir);
});

function guardar() {
  if (!props.existencia) {
    return;
  }
  emit('guardar', {
    id_uniforme_talla: props.existencia.id_uniforme_talla,
    existencias: form.existencias ?? 0,
    motivo_bitacora: cantidadCambio.value ? form.motivoCambio.trim() : '',
  });
}

function cerrar() {
  cerrarModal('modalEditarExistenciaUniforme');
}

defineExpose({ cerrar });
</script>

<template>
  <ModalBase
    id="modalEditarExistenciaUniforme"
    icono="bi-pencil-square"
    titulo="Editar Existencias"
    texto-guardar="Guardar Cambios"
    :error="error"
    :guardando="guardando"
    @guardar="guardar"
  >
    <div class="row">
      <div class="col-8 mb-3">
        <label class="etiqueta-campo form-label">Uniforme</label>
        <input :value="existencia?.uniforme ?? ''" type="text" class="form-control text-capitalize" disabled />
      </div>
      <div class="col-4 mb-3">
        <label class="etiqueta-campo form-label">Talla</label>
        <input :value="existencia?.talla ?? ''" type="text" class="form-control" disabled />
      </div>
    </div>
    <div class="mb-3">
      <label class="etiqueta-campo form-label">Existencias <span class="text-danger">*</span></label>
      <input v-model.number="form.existencias" type="number" class="form-control" min="0" step="1" placeholder="0" />
    </div>
    <div v-if="cantidadCambio" class="mb-3">
      <label class="etiqueta-campo form-label">Motivo del cambio de existencias <span class="text-danger">*</span></label>
      <textarea
        v-model="form.motivoCambio"
        class="form-control"
        rows="2"
        maxlength="500"
        placeholder="Ej. conteo físico del inventario"
        autocomplete="off"
      ></textarea>
      <div class="form-text">Queda registro de este motivo y de quién hizo el cambio.</div>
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
