<script setup lang="ts">
import { onMounted, onUnmounted, reactive, watch } from 'vue';
import ModalBase from '@/components/modales/ModalBase.vue';
import type { Uniforme, DatosEdicionUniforme } from './tipos';
import { cerrarModal } from '@/utils/modal';

const props = withDefaults(
  defineProps<{
    uniforme: Uniforme | null;
    guardando?: boolean;
    error?: string | null;
  }>(),
  {
    guardando: false,
    error: null,
  },
);

const emit = defineEmits<{
  guardar: [datos: DatosEdicionUniforme];
}>();

const form = reactive({
  nombre: '',
  descripcion: '',
  monto: null as number | null,
  existencias: null as number | null,
});

function cargarFormulario(uniforme: Uniforme | null) {
  form.nombre = uniforme?.nombre ?? '';
  form.descripcion = uniforme?.descripcion ?? '';
  form.monto = uniforme?.monto ?? null;
  form.existencias = uniforme?.existencias ?? null;
}

// Precarga el formulario cada vez que se selecciona un uniforme distinto para editar.
watch(() => props.uniforme, cargarFormulario, { immediate: true });

// Si se reabre el modal para el mismo uniforme (misma referencia, el watch de arriba
// no se dispara), se vuelve a cargar desde props.uniforme para descartar cualquier
// cambio sin guardar de una apertura anterior.
function recargarAlAbrir() {
  cargarFormulario(props.uniforme);
}
let elementoModal: HTMLElement | null = null;
onMounted(() => {
  elementoModal = document.getElementById('modalEditarUniforme');
  elementoModal?.addEventListener('show.bs.modal', recargarAlAbrir);
});
onUnmounted(() => {
  elementoModal?.removeEventListener('show.bs.modal', recargarAlAbrir);
});

function guardar() {
  if (!props.uniforme) {
    return;
  }
  emit('guardar', {
    id_uniforme: props.uniforme.id_uniforme,
    nombre: form.nombre,
    descripcion: form.descripcion,
    monto: form.monto ?? 0,
    existencias: form.existencias ?? 0,
  });
}

function cerrar() {
  cerrarModal('modalEditarUniforme');
}

defineExpose({ cerrar });
</script>

<template>
  <ModalBase
    id="modalEditarUniforme"
    icono="bi-pencil-square"
    titulo="Editar Uniforme"
    texto-guardar="Guardar Cambios"
    :error="error"
    :guardando="guardando"
    @guardar="guardar"
  >
    <div class="mb-3">
      <label class="etiqueta-campo form-label">Nombre <span class="text-danger">*</span></label>
      <input v-model="form.nombre" type="text" class="form-control" placeholder="ej: Uniforme diario" />
    </div>
    <div class="mb-3">
      <label class="etiqueta-campo form-label">Descripción</label>
      <textarea v-model="form.descripcion" class="form-control" rows="2" placeholder="ej: Playera, pantalón y suéter"></textarea>
    </div>
    <div class="row">
      <div class="col-6 mb-3">
        <label class="etiqueta-campo form-label">Precio <span class="text-danger">*</span></label>
        <div class="input-group">
          <span class="input-group-text">Q</span>
          <input v-model.number="form.monto" type="number" class="form-control" min="0" step="0.01" placeholder="0.00" />
        </div>
      </div>
      <div class="col-6 mb-3">
        <label class="etiqueta-campo form-label">Existencias</label>
        <input v-model.number="form.existencias" type="number" class="form-control" min="0" step="1" placeholder="0" />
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
