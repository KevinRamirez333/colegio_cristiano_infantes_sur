<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive } from 'vue';
import ModalBase from '@/components/modales/ModalBase.vue';
import EvitarAutoCompletado from '@/components/camposInformacion/EvitarAutoCompletado.vue';
import type { DatosNuevoLibro, EditorialOpcion } from './tipos';
import { cerrarModal } from '@/utils/modal';
import { capitalizarTexto } from '@/utils/capitalizarTexto';

const props = withDefaults(
  defineProps<{
    editoriales: EditorialOpcion[];
    guardando?: boolean;
    error?: string | null;
  }>(),
  {
    guardando: false,
    error: null,
  },
);

const emit = defineEmits<{
  guardar: [datos: DatosNuevoLibro];
}>();

const form = reactive({
  nombre: '',
  descripcion: '',
  monto: null as number | null,
  existencias: null as number | null,
  id_editorial: null as number | null,
});

// Solo se pueden asignar editoriales activas a un libro nuevo.
const editorialesDisponibles = computed(() => props.editoriales.filter((e) => e.estado === 'activo'));

function limpiarFormulario() {
  form.nombre = '';
  form.descripcion = '';
  form.monto = null;
  form.existencias = null;
  form.id_editorial = null;
}

function guardar() {
  emit('guardar', {
    nombre: form.nombre,
    descripcion: form.descripcion,
    monto: form.monto ?? 0,
    existencias: form.existencias ?? 0,
    id_editorial: form.id_editorial ?? 0,
  });
}

function cerrar() {
  cerrarModal('modalCrearLibro');
}

// Limpia los campos cada vez que se abre el modal, para que no arrastre
// los datos del libro creado en la apertura anterior.
let elementoModal: HTMLElement | null = null;
onMounted(() => {
  elementoModal = document.getElementById('modalCrearLibro');
  elementoModal?.addEventListener('show.bs.modal', limpiarFormulario);
});
onUnmounted(() => {
  elementoModal?.removeEventListener('show.bs.modal', limpiarFormulario);
});

defineExpose({ cerrar });
</script>

<template>
  <ModalBase
    id="modalCrearLibro"
    icono="bi-book"
    titulo="Crear Nuevo Libro"
    texto-guardar="Guardar Libro"
    :error="error"
    :guardando="guardando"
    @guardar="guardar"
  >
    <EvitarAutoCompletado />

    <div class="mb-3">
      <label class="etiqueta-campo form-label">Nombre <span class="text-danger">*</span></label>
      <input v-model="form.nombre" type="text" class="form-control" placeholder="ej: Matemática 1" />
    </div>
    <div class="mb-3">
      <label class="etiqueta-campo form-label">Editorial <span class="text-danger">*</span></label>
      <select v-model="form.id_editorial" class="form-select">
        <option :value="null" disabled>Selecciona una editorial</option>
        <option v-for="editorial in editorialesDisponibles" :key="editorial.id_editorial" :value="editorial.id_editorial">
          {{ capitalizarTexto(editorial.nombre) }}
        </option>
      </select>
    </div>
    <div class="mb-3">
      <label class="etiqueta-campo form-label">Descripción</label>
      <textarea v-model="form.descripcion" class="form-control" rows="2" placeholder="ej: Texto de matemática para primer grado"></textarea>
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
