<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive, watch } from 'vue';
import ModalBase from '@/components/modales/ModalBase.vue';
import type { Libro, DatosEdicionLibro, EditorialOpcion } from './tipos';
import { cerrarModal } from '@/utils/modal';
import { capitalizarTexto } from '@/utils/capitalizarTexto';
import { fechaHoraLocalAhora } from '@/utils/fechaLocal';

const props = withDefaults(
  defineProps<{
    libro: Libro | null;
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
  guardar: [datos: DatosEdicionLibro];
}>();

const form = reactive({
  nombre: '',
  descripcion: '',
  monto: null as number | null,
  existencias: null as number | null,
  id_editorial: null as number | null,
  motivo: '',
});

// Se ofrecen las editoriales activas y, aunque se haya desactivado, la que el libro ya tiene.
const editorialesDisponibles = computed(() =>
  props.editoriales.filter((e) => e.estado === 'activo' || e.id_editorial === props.libro?.id_editorial),
);

function cargarFormulario(libro: Libro | null) {
  form.nombre = libro?.nombre ?? '';
  form.descripcion = libro?.descripcion ?? '';
  form.monto = libro?.monto ?? null;
  form.existencias = libro?.existencias ?? null;
  form.id_editorial = libro?.id_editorial ?? null;
  form.motivo = '';
}

// El motivo solo es obligatorio cuando el monto realmente cambia respecto al libro
// original: editar nombre/descripción/existencias sin tocar el precio no necesita
// justificación (mismo criterio que decide el backend en libro.repository.mysql.ts).
const cambioMonto = computed(() => props.libro !== null && Number(form.monto ?? 0) !== Number(props.libro.monto));
const puedeGuardar = computed(() => !cambioMonto.value || form.motivo.trim().length > 0);

// Precarga el formulario cada vez que se selecciona un libro distinto para editar.
watch(() => props.libro, cargarFormulario, { immediate: true });

// Si se reabre el modal para el mismo libro (misma referencia, el watch de arriba
// no se dispara), se vuelve a cargar desde props.libro para descartar cualquier
// cambio sin guardar de una apertura anterior.
function recargarAlAbrir() {
  cargarFormulario(props.libro);
}
let elementoModal: HTMLElement | null = null;
onMounted(() => {
  elementoModal = document.getElementById('modalEditarLibro');
  elementoModal?.addEventListener('show.bs.modal', recargarAlAbrir);
});
onUnmounted(() => {
  elementoModal?.removeEventListener('show.bs.modal', recargarAlAbrir);
});

function guardar() {
  if (!props.libro) {
    return;
  }
  emit('guardar', {
    id_libro: props.libro.id_libro,
    nombre: form.nombre,
    descripcion: form.descripcion,
    monto: form.monto ?? 0,
    existencias: form.existencias ?? 0,
    id_editorial: form.id_editorial ?? 0,
    motivo: cambioMonto.value ? form.motivo.trim() : undefined,
  });
}

function cerrar() {
  cerrarModal('modalEditarLibro');
}

defineExpose({ cerrar });
</script>

<template>
  <ModalBase
    id="modalEditarLibro"
    icono="bi-pencil-square"
    titulo="Editar Libro"
    texto-guardar="Guardar Cambios"
    :error="error"
    :guardando="guardando"
    :deshabilitar-guardar="!puedeGuardar"
    @guardar="guardar"
  >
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

    <div v-if="cambioMonto" class="mb-3">
      <label class="etiqueta-campo form-label">Motivo del cambio de precio <span class="text-danger">*</span></label>
      <!-- Campos señuelo para engañar al autocompletado del navegador -->
      <input
        type="text"
        name="falsausernameremembered"
        style="width: 0; height: 0; position: absolute; opacity: 0; overflow: hidden; z-index: -1"
        tabindex="-1"
      />
      <input
        type="password"
        name="falsapasswordremembered"
        style="width: 0; height: 0; position: absolute; opacity: 0; overflow: hidden; z-index: -1"
        tabindex="-1"
      />
      <textarea
        v-model="form.motivo"
        class="form-control"
        rows="2"
        maxlength="500"
        placeholder="Ej. ajuste anual de precios"
        autocomplete="off"
        autocorrect="off"
        autocapitalize="off"
        spellcheck="false"
        data-form-type="other"
        data-lpignore="true"
        data-1p-ignore
      ></textarea>
      <div class="form-text">El precio de este libro ya estaba configurado; queda registro de este cambio en el historial.</div>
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
