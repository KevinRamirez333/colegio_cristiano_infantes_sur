<script setup lang="ts">
import { onMounted, onUnmounted, reactive, watch } from 'vue';
import ModalBase from '@/components/modales/ModalBase.vue';
import type { Actividad, DatosEdicionActividad } from './tipos';
import { cerrarModal } from '@/utils/modal';

const props = withDefaults(
  defineProps<{
    actividad: Actividad | null;
    guardando?: boolean;
    error?: string | null;
  }>(),
  {
    guardando: false,
    error: null,
  },
);

const emit = defineEmits<{
  guardar: [datos: DatosEdicionActividad];
}>();

const form = reactive({
  nombre: '',
  descripcion: '',
  tipo: 'académica' as 'académica' | 'cultural' | 'deportiva',
  monto: 0,
  fecha_actividad: '',
  hora_inicio: '',
});

function cargarFormulario(actividad: Actividad | null) {
  form.nombre = actividad?.nombre ?? '';
  form.descripcion = actividad?.descripcion ?? '';
  form.tipo = actividad?.tipo ?? 'académica';
  form.monto = actividad?.monto ?? 0;
  form.fecha_actividad = actividad?.fecha_actividad ?? '';
  form.hora_inicio = actividad?.hora_inicio ?? '';
}

// Precarga el formulario cada vez que se selecciona una actividad distinta para editar.
watch(() => props.actividad, cargarFormulario, { immediate: true });

// Si se reabre el modal para la misma actividad (misma referencia, el watch de arriba
// no se dispara), se vuelve a cargar desde props.actividad para descartar cualquier
// cambio sin guardar de una apertura anterior.
function recargarAlAbrir() {
  cargarFormulario(props.actividad);
}
let elementoModal: HTMLElement | null = null;
onMounted(() => {
  elementoModal = document.getElementById('modalEditarActividad');
  elementoModal?.addEventListener('show.bs.modal', recargarAlAbrir);
});
onUnmounted(() => {
  elementoModal?.removeEventListener('show.bs.modal', recargarAlAbrir);
});

function guardar() {
  if (!props.actividad) {
    return;
  }
  emit('guardar', {
    id_actividad: props.actividad.id_actividad,
    nombre: form.nombre,
    descripcion: form.descripcion,
    tipo: form.tipo,
    monto: form.monto,
    fecha_actividad: form.fecha_actividad,
    hora_inicio: form.hora_inicio,
  });
}

function cerrar() {
  cerrarModal('modalEditarActividad');
}

defineExpose({ cerrar });
</script>

<template>
  <ModalBase
    id="modalEditarActividad"
    icono="bi-pencil-square"
    titulo="Editar Actividad"
    texto-guardar="Guardar Cambios"
    :error="error"
    :guardando="guardando"
    @guardar="guardar"
  >
    <div class="mb-3">
      <label class="etiqueta-campo form-label">Nombre <span class="text-danger">*</span></label>
      <input v-model="form.nombre" type="text" class="form-control" placeholder="ej: Feria Científica" />
    </div>

    <div class="row g-2">
      <div class="col-6">
        <label class="etiqueta-campo form-label">Tipo <span class="text-danger">*</span></label>
        <select v-model="form.tipo" class="form-select">
          <option value="académica">Académica</option>
          <option value="cultural">Cultural</option>
          <option value="deportiva">Deportiva</option>
        </select>
      </div>
      <div class="col-6">
        <label class="etiqueta-campo form-label">Monto <span class="text-danger">*</span></label>
        <input v-model.number="form.monto" type="number" step="0.01" min="0" class="form-control" placeholder="0.00" />
      </div>
    </div>

    <div class="row g-2 mt-0">
      <div class="col-6">
        <label class="etiqueta-campo form-label">Fecha de la Actividad</label>
        <input v-model="form.fecha_actividad" type="date" class="form-control" />
      </div>
      <div class="col-6">
        <label class="etiqueta-campo form-label">Hora de Inicio</label>
        <input v-model="form.hora_inicio" type="time" class="form-control" />
      </div>
    </div>

    <div class="mb-3 mt-3">
      <label class="etiqueta-campo form-label">Descripción</label>
      <textarea v-model="form.descripcion" class="form-control" rows="2" placeholder="Descripción (opcional)"></textarea>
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

.form-control:focus,
.form-select:focus {
  border-color: var(--bs-primary);
  box-shadow: 0 0 0 0.25rem rgba(var(--bs-primary-rgb), 0.15);
}
</style>
