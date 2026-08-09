<script setup lang="ts">
import { onMounted, onUnmounted, reactive, watch } from 'vue';
import ModalBase from '@/components/modales/ModalBase.vue';
import type { Grado, DatosEdicionGrado, NivelDisponible } from './tipos';
import { cerrarModal } from '@/utils/modal';

const props = withDefaults(
  defineProps<{
    grado: Grado | null;
    niveles?: NivelDisponible[];
    guardando?: boolean;
    error?: string | null;
  }>(),
  {
    niveles: () => [],
    guardando: false,
    error: null,
  },
);

const emit = defineEmits<{
  guardar: [datos: DatosEdicionGrado];
}>();

const form = reactive({
  nombre: '',
  idNivel: null as number | null,
});

function cargarFormulario(grado: Grado | null) {
  form.nombre = grado?.nombre ?? '';
  form.idNivel = grado?.id_nivel ?? null;
}

// Precarga el formulario cada vez que se selecciona un grado distinto para editar.
watch(() => props.grado, cargarFormulario, { immediate: true });

// Si se reabre el modal para el mismo grado (misma referencia, el watch de arriba
// no se dispara), se vuelve a cargar desde props.grado para descartar cualquier
// cambio sin guardar de una apertura anterior.
function recargarAlAbrir() {
  cargarFormulario(props.grado);
}
let elementoModal: HTMLElement | null = null;
onMounted(() => {
  elementoModal = document.getElementById('modalEditarGrado');
  elementoModal?.addEventListener('show.bs.modal', recargarAlAbrir);
});
onUnmounted(() => {
  elementoModal?.removeEventListener('show.bs.modal', recargarAlAbrir);
});

function guardar() {
  if (!props.grado || !form.idNivel) {
    return;
  }
  emit('guardar', {
    id_grado: props.grado.id_grado,
    id_nivel: form.idNivel,
    nombre: form.nombre,
  });
}

function cerrar() {
  cerrarModal('modalEditarGrado');
}

defineExpose({ cerrar });
</script>

<template>
  <ModalBase
    id="modalEditarGrado"
    icono="bi-pencil-square"
    titulo="Editar Grado"
    texto-guardar="Guardar Cambios"
    :error="error"
    :guardando="guardando"
    :deshabilitar-guardar="!form.idNivel"
    @guardar="guardar"
  >
    <div class="mb-3">
      <label class="etiqueta-campo form-label">Nombre <span class="text-danger">*</span></label>
      <input v-model="form.nombre" type="text" class="form-control" placeholder="ej: Primero" />
    </div>

    <div class="mb-3">
      <label class="etiqueta-campo form-label">Nivel Educativo <span class="text-danger">*</span></label>
      <select v-model="form.idNivel" class="form-select">
        <option :value="null" disabled>Selecciona un nivel educativo…</option>
        <option v-for="nivel in niveles" :key="nivel.id_nivel" :value="nivel.id_nivel">
          {{ nivel.nombre }}
        </option>
      </select>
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
