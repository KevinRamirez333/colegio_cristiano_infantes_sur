<script setup lang="ts">
import { onMounted, onUnmounted, reactive, watch } from 'vue';
import ModalBase from '@/components/modales/ModalBase.vue';
import type { DatosNuevaActividad } from './tipos';
import { cerrarModal } from '@/utils/modal';

withDefaults(
  defineProps<{
    guardando?: boolean;
    error?: string | null;
  }>(),
  {
    guardando: false,
    error: null,
  },
);

const emit = defineEmits<{
  guardar: [datos: DatosNuevaActividad];
}>();

const form = reactive({
  nombre: '',
  descripcion: '',
  tipo: 'académica' as 'académica' | 'cultural' | 'deportiva',
  tieneCosto: true,
  monto: 0,
  fecha_actividad: '',
  hora_inicio: '',
});

// Si se desmarca "tiene costo" el monto se fuerza a 0 (actividad sin costo, ej. dentro
// del colegio); el backend ya acepta monto = 0 como válido.
watch(
  () => form.tieneCosto,
  (tieneCosto) => {
    if (!tieneCosto) form.monto = 0;
  },
);

function limpiarFormulario() {
  form.nombre = '';
  form.descripcion = '';
  form.tipo = 'académica';
  form.tieneCosto = true;
  form.monto = 0;
  form.fecha_actividad = '';
  form.hora_inicio = '';
}

function guardar() {
  emit('guardar', {
    nombre: form.nombre,
    descripcion: form.descripcion,
    tipo: form.tipo,
    monto: form.monto,
    fecha_actividad: form.fecha_actividad,
    hora_inicio: form.hora_inicio,
  });
}

function cerrar() {
  cerrarModal('modalCrearActividad');
}

// Limpia los campos cada vez que se abre el modal, para que no arrastre
// los datos de la actividad creada en la apertura anterior.
let elementoModal: HTMLElement | null = null;
onMounted(() => {
  elementoModal = document.getElementById('modalCrearActividad');
  elementoModal?.addEventListener('show.bs.modal', limpiarFormulario);
});
onUnmounted(() => {
  elementoModal?.removeEventListener('show.bs.modal', limpiarFormulario);
});

defineExpose({ cerrar });
</script>

<template>
  <ModalBase
    id="modalCrearActividad"
    icono="bi-stars"
    titulo="Crear Nueva Actividad"
    texto-guardar="Guardar Actividad"
    :error="error"
    :guardando="guardando"
    @guardar="guardar"
  >
    <div class="mb-3">
      <label class="etiqueta-campo form-label">Nombre <span class="text-danger">*</span></label>
      <input v-model="form.nombre" type="text" class="form-control" placeholder="ej: Feria Científica" />
    </div>

    <div class="row g-2">
      <div :class="form.tieneCosto ? 'col-6' : 'col-12'">
        <label class="etiqueta-campo form-label">Tipo <span class="text-danger">*</span></label>
        <select v-model="form.tipo" class="form-select">
          <option value="académica">Académica</option>
          <option value="cultural">Cultural</option>
          <option value="deportiva">Deportiva</option>
        </select>
      </div>
      <div v-if="form.tieneCosto" class="col-6">
        <label class="etiqueta-campo form-label">Monto <span class="text-danger">*</span></label>
        <input v-model.number="form.monto" type="number" step="0.01" min="0.01" class="form-control" placeholder="0.00" />
      </div>
    </div>

    <div class="form-check form-switch mt-2 mb-3">
      <input
        id="switchTieneCostoActividad"
        v-model="form.tieneCosto"
        class="form-check-input"
        type="checkbox"
        role="switch"
      />
      <label class="form-check-label" for="switchTieneCostoActividad">¿Esta actividad tiene costo?</label>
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
