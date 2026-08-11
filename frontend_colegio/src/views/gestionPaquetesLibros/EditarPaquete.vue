<script setup lang="ts">
import { onMounted, onUnmounted, reactive, watch } from 'vue';
import ModalBase from '@/components/modales/ModalBase.vue';
import type { Paquete, DatosEdicionPaquete, GradoDisponible } from './tipos';
import { cerrarModal } from '@/utils/modal';

const props = withDefaults(
  defineProps<{
    paquete: Paquete | null;
    grados?: GradoDisponible[];
    guardando?: boolean;
    error?: string | null;
  }>(),
  {
    grados: () => [],
    guardando: false,
    error: null,
  },
);

const emit = defineEmits<{
  guardar: [datos: DatosEdicionPaquete];
}>();

const form = reactive({
  nombre: '',
  descripcion: '',
  idGrado: null as number | null,
});

function cargarFormulario(paquete: Paquete | null) {
  form.nombre = paquete?.nombre ?? '';
  form.descripcion = paquete?.descripcion ?? '';
  form.idGrado = paquete?.id_grado ?? null;
}

// Precarga el formulario cada vez que se selecciona un paquete distinto para editar.
watch(() => props.paquete, cargarFormulario, { immediate: true });

// Si se reabre el modal para el mismo paquete (misma referencia, el watch de arriba
// no se dispara), se vuelve a cargar desde props.paquete para descartar cualquier
// cambio sin guardar de una apertura anterior.
function recargarAlAbrir() {
  cargarFormulario(props.paquete);
}
let elementoModal: HTMLElement | null = null;
onMounted(() => {
  elementoModal = document.getElementById('modalEditarPaquete');
  elementoModal?.addEventListener('show.bs.modal', recargarAlAbrir);
});
onUnmounted(() => {
  elementoModal?.removeEventListener('show.bs.modal', recargarAlAbrir);
});

function guardar() {
  if (!props.paquete || !form.idGrado) {
    return;
  }
  emit('guardar', {
    id_paquete: props.paquete.id_paquete,
    id_grado: form.idGrado,
    nombre: form.nombre,
    descripcion: form.descripcion,
  });
}

function cerrar() {
  cerrarModal('modalEditarPaquete');
}

defineExpose({ cerrar });
</script>

<template>
  <ModalBase
    id="modalEditarPaquete"
    icono="bi-pencil-square"
    titulo="Editar Paquete"
    texto-guardar="Guardar Cambios"
    :error="error"
    :guardando="guardando"
    :deshabilitar-guardar="!form.idGrado"
    @guardar="guardar"
  >
    <div class="mb-3">
      <label class="etiqueta-campo form-label">Nombre <span class="text-danger">*</span></label>
      <input v-model="form.nombre" type="text" class="form-control" placeholder="ej: Paquete Básico" />
    </div>

    <div class="mb-3">
      <label class="etiqueta-campo form-label">Grado <span class="text-danger">*</span></label>
      <select v-model="form.idGrado" class="form-select">
        <option :value="null" disabled>Selecciona un grado…</option>
        <option v-for="grado in grados" :key="grado.id_grado" :value="grado.id_grado">
          {{ grado.nombre }}
        </option>
      </select>
    </div>

    <div class="mb-3">
      <label class="etiqueta-campo form-label">Descripción</label>
      <textarea v-model="form.descripcion" class="form-control" rows="2" placeholder="ej: Libros de texto básicos para el grado"></textarea>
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
