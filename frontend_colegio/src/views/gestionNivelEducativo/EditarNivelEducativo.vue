<script setup lang="ts">
import { onMounted, onUnmounted, reactive, watch } from 'vue';
import ModalBase from '@/components/modales/ModalBase.vue';
import type { NivelEducativo, DatosEdicionNivel } from './tipos';
import { cerrarModal } from '@/utils/modal';

const props = withDefaults(
  defineProps<{
    nivel: NivelEducativo | null;
    guardando?: boolean;
    error?: string | null;
  }>(),
  {
    guardando: false,
    error: null,
  },
);

const emit = defineEmits<{
  guardar: [datos: DatosEdicionNivel];
}>();

const form = reactive({
  nombre: '',
  montoMensual: 0,
});

function cargarFormulario(nivel: NivelEducativo | null) {
  form.nombre = nivel?.nombre ?? '';
  form.montoMensual = nivel?.monto_mensual ?? 0;
}

// Precarga el formulario cada vez que se selecciona un nivel distinto para editar.
watch(() => props.nivel, cargarFormulario, { immediate: true });

// Si se reabre el modal para el mismo nivel (misma referencia, el watch de arriba
// no se dispara), se vuelve a cargar desde props.nivel para descartar cualquier
// cambio sin guardar de una apertura anterior.
function recargarAlAbrir() {
  cargarFormulario(props.nivel);
}
let elementoModal: HTMLElement | null = null;
onMounted(() => {
  elementoModal = document.getElementById('modalEditarNivelEducativo');
  elementoModal?.addEventListener('show.bs.modal', recargarAlAbrir);
});
onUnmounted(() => {
  elementoModal?.removeEventListener('show.bs.modal', recargarAlAbrir);
});

function guardar() {
  if (!props.nivel) {
    return;
  }
  emit('guardar', {
    id_nivel: props.nivel.id_nivel,
    nombre: form.nombre,
    monto_mensual: form.montoMensual,
  });
}

function cerrar() {
  cerrarModal('modalEditarNivelEducativo');
}

defineExpose({ cerrar });
</script>

<template>
  <ModalBase
    id="modalEditarNivelEducativo"
    icono="bi-pencil-square"
    titulo="Editar Nivel Educativo"
    texto-guardar="Guardar Cambios"
    :error="error"
    :guardando="guardando"
    @guardar="guardar"
  >
    <div class="mb-3">
      <label class="etiqueta-campo form-label">Nombre <span class="text-danger">*</span></label>
      <input v-model="form.nombre" type="text" class="form-control" placeholder="ej: Primaria" />
    </div>

    <div class="mb-3">
      <label class="etiqueta-campo form-label">Monto Mensual <span class="text-danger">*</span></label>
      <div class="input-group">
        <span class="input-group-text">Q</span>
        <input v-model.number="form.montoMensual" type="number" min="0" step="0.01" class="form-control" placeholder="0.00" />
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
