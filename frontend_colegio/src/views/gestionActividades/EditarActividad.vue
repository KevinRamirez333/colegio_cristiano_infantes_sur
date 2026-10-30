<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive, watch } from 'vue';
import ModalBase from '@/components/modales/ModalBase.vue';
import EvitarAutoCompletado from '@/components/camposInformacion/EvitarAutoCompletado.vue';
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
  tieneCosto: true,
  monto: 0,
  fecha_actividad: '',
  hora_inicio: '',
  motivo: '',
});

function cargarFormulario(actividad: Actividad | null) {
  form.nombre = actividad?.nombre ?? '';
  form.descripcion = actividad?.descripcion ?? '';
  form.tipo = actividad?.tipo ?? 'académica';
  form.tieneCosto = Number(actividad?.monto ?? 0) > 0;
  form.monto = actividad?.monto ?? 0;
  // El backend devuelve la fecha como ISO completo (2026-10-30T06:00:00.000Z); el input de tipo
  // date solo acepta YYYY-MM-DD, y con el ISO completo se queda vacío.
  form.fecha_actividad = actividad?.fecha_actividad ? String(actividad.fecha_actividad).slice(0, 10) : '';
  form.hora_inicio = actividad?.hora_inicio ?? '';
  form.motivo = '';
}

// Si se desmarca "tiene costo" el monto se fuerza a 0 (cuenta como cambio de monto,
// así que sigue pidiendo motivo si la actividad ya tenía un precio, igual que cualquier
// otro cambio de precio).
watch(
  () => form.tieneCosto,
  (tieneCosto) => {
    if (!tieneCosto) form.monto = 0;
  },
);

// El motivo solo es obligatorio cuando el monto realmente cambia respecto a la
// actividad original: editar nombre/descripción/tipo/fecha/hora sin tocar el precio
// no necesita justificación (mismo criterio que decide el backend en
// actividad.repository.mysql.ts).
const cambioMonto = computed(() => props.actividad !== null && Number(form.monto ?? 0) !== Number(props.actividad.monto));
const puedeGuardar = computed(() => !cambioMonto.value || form.motivo.trim().length > 0);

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
    motivo: cambioMonto.value ? form.motivo.trim() : undefined,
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
    :deshabilitar-guardar="!puedeGuardar"
    @guardar="guardar"
  >
    <EvitarAutoCompletado />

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
        id="switchTieneCostoEditarActividad"
        v-model="form.tieneCosto"
        class="form-check-input"
        type="checkbox"
        role="switch"
      />
      <label class="form-check-label" for="switchTieneCostoEditarActividad">¿Esta actividad tiene costo?</label>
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

    <div v-if="cambioMonto" class="mb-3">
      <label class="etiqueta-campo form-label">Motivo del cambio de precio <span class="text-danger">*</span></label>
      <textarea
        v-model="form.motivo"
        class="form-control"
        rows="2"
        maxlength="500"
        placeholder="Ej. ajuste de costos del evento"
        autocomplete="off"
      ></textarea>
      <div class="form-text">El precio de esta actividad ya estaba configurado; queda registro de este cambio en el historial.</div>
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
