<script setup lang="ts">
import { onMounted, onUnmounted, reactive, watch } from 'vue';
import ModalBase from '@/components/modales/ModalBase.vue';
import type { DatosEdicionTalla, Talla } from './tipos';
import { cerrarModal } from '@/utils/modal';

const props = withDefaults(
  defineProps<{
    talla: Talla | null;
    guardando?: boolean;
    error?: string | null;
  }>(),
  {
    guardando: false,
    error: null,
  },
);

const emit = defineEmits<{
  guardar: [datos: DatosEdicionTalla];
}>();

const form = reactive({
  nombre: '',
});

function cargarFormulario(talla: Talla | null) {
  form.nombre = talla?.nombre ?? '';
}

// Precarga el formulario cada vez que se selecciona una talla distinta para editar.
watch(() => props.talla, cargarFormulario, { immediate: true });

// Si se reabre el modal para la misma talla (misma referencia, el watch de arriba
// no se dispara), se vuelve a cargar desde props.talla para descartar cualquier
// cambio sin guardar de una apertura anterior.
function recargarAlAbrir() {
  cargarFormulario(props.talla);
}
let elementoModal: HTMLElement | null = null;
onMounted(() => {
  elementoModal = document.getElementById('modalEditarTalla');
  elementoModal?.addEventListener('show.bs.modal', recargarAlAbrir);
});
onUnmounted(() => {
  elementoModal?.removeEventListener('show.bs.modal', recargarAlAbrir);
});

function guardar() {
  if (!props.talla) {
    return;
  }
  emit('guardar', {
    id_talla: props.talla.id_talla,
    nombre: form.nombre,
  });
}

function cerrar() {
  cerrarModal('modalEditarTalla');
}

defineExpose({ cerrar });
</script>

<template>
  <ModalBase
    id="modalEditarTalla"
    icono="bi-pencil-square"
    titulo="Editar Talla"
    texto-guardar="Guardar Cambios"
    :error="error"
    :guardando="guardando"
    @guardar="guardar"
  >
    <div class="mb-3">
      <label class="etiqueta-campo form-label">Nombre <span class="text-danger">*</span></label>
      <input v-model="form.nombre" type="text" class="form-control" maxlength="8" placeholder="ej: M, XL, 12" />
      <div class="form-text">Una talla que ya tuvo ventas no se puede renombrar.</div>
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
