<script setup lang="ts">
import { onMounted, onUnmounted, reactive, watch } from 'vue';
import ModalBase from '@/components/modales/ModalBase.vue';
import type { DatosEdicionTipoEgreso, TipoEgreso } from './tipos';
import { cerrarModal } from '@/utils/modal';

const props = withDefaults(
  defineProps<{
    tipoEgreso: TipoEgreso | null;
    guardando?: boolean;
    error?: string | null;
  }>(),
  {
    guardando: false,
    error: null,
  },
);

const emit = defineEmits<{
  guardar: [datos: DatosEdicionTipoEgreso];
}>();

const form = reactive({
  nombre: '',
});

function cargarFormulario(tipoEgreso: TipoEgreso | null) {
  form.nombre = tipoEgreso?.nombre ?? '';
}

// Precarga el formulario cada vez que se selecciona un tipo de egreso distinto para editar.
watch(() => props.tipoEgreso, cargarFormulario, { immediate: true });

// Si se reabre el modal para el mismo tipo de egreso (misma referencia, el watch de arriba
// no se dispara), se vuelve a cargar desde props.tipoEgreso para descartar cualquier
// cambio sin guardar de una apertura anterior.
function recargarAlAbrir() {
  cargarFormulario(props.tipoEgreso);
}
let elementoModal: HTMLElement | null = null;
onMounted(() => {
  elementoModal = document.getElementById('modalEditarTipoEgreso');
  elementoModal?.addEventListener('show.bs.modal', recargarAlAbrir);
});
onUnmounted(() => {
  elementoModal?.removeEventListener('show.bs.modal', recargarAlAbrir);
});

function guardar() {
  if (!props.tipoEgreso) {
    return;
  }
  emit('guardar', {
    id_tipo_egreso: props.tipoEgreso.id_tipo_egreso,
    nombre: form.nombre,
  });
}

function cerrar() {
  cerrarModal('modalEditarTipoEgreso');
}

defineExpose({ cerrar });
</script>

<template>
  <ModalBase
    id="modalEditarTipoEgreso"
    icono="bi-pencil-square"
    titulo="Editar Tipo de Egreso"
    texto-guardar="Guardar Cambios"
    :error="error"
    :guardando="guardando"
    @guardar="guardar"
  >
    <div class="mb-3">
      <label class="etiqueta-campo form-label">Nombre <span class="text-danger">*</span></label>
      <input v-model="form.nombre" type="text" class="form-control" placeholder="ej: Servicios básicos" />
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
