<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive, watch } from 'vue';
import ModalBase from '@/components/modales/ModalBase.vue';
import type { DatosEdicionHorario, Horario } from './tipos';
import { cerrarModal } from '@/utils/modal';
import { capitalizarTexto } from '@/utils/capitalizarTexto';

const DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'];

const props = withDefaults(
  defineProps<{
    horario: Horario | null;
    guardando?: boolean;
    error?: string | null;
  }>(),
  {
    guardando: false,
    error: null,
  },
);

const emit = defineEmits<{
  guardar: [datos: DatosEdicionHorario];
}>();

const form = reactive({
  dia: 'Lunes',
  horaInicio: '',
  horaFin: '',
});

function cargarFormulario(horario: Horario | null) {
  form.dia = horario?.dia ?? 'Lunes';
  form.horaInicio = horario?.hora_inicio ?? '';
  form.horaFin = horario?.hora_fin ?? '';
}

// Precarga el formulario cada vez que se selecciona un horario distinto para editar.
watch(() => props.horario, cargarFormulario, { immediate: true });

// Si se reabre el modal para el mismo horario (misma referencia, el watch de
// arriba no se dispara), se vuelve a cargar desde props.horario para descartar
// cualquier cambio sin guardar de una apertura anterior.
function recargarAlAbrir() {
  cargarFormulario(props.horario);
}
let elementoModal: HTMLElement | null = null;
onMounted(() => {
  elementoModal = document.getElementById('modalEditarHorario');
  elementoModal?.addEventListener('show.bs.modal', recargarAlAbrir);
});
onUnmounted(() => {
  elementoModal?.removeEventListener('show.bs.modal', recargarAlAbrir);
});

const horaInvalida = computed(
  () => !!form.horaInicio && !!form.horaFin && form.horaFin <= form.horaInicio,
);

function guardar() {
  if (!props.horario || !form.dia || !form.horaInicio || !form.horaFin || horaInvalida.value) {
    return;
  }
  emit('guardar', {
    id_horario: props.horario.id_horario,
    dia: form.dia,
    hora_inicio: form.horaInicio,
    hora_fin: form.horaFin,
  });
}

function cerrar() {
  cerrarModal('modalEditarHorario');
}

defineExpose({ cerrar });
</script>

<template>
  <ModalBase
    id="modalEditarHorario"
    icono="bi-pencil-square"
    titulo="Editar Horario"
    texto-guardar="Guardar Cambios"
    :error="error"
    :guardando="guardando"
    :deshabilitar-guardar="!form.horaInicio || !form.horaFin || horaInvalida"
    @guardar="guardar"
  >
    <div class="mb-3">
      <label class="etiqueta-campo form-label">Materia</label>
      <p class="form-control-plaintext fw-semibold text-dark mb-0">
        {{ horario?.catedratico }} — {{ horario?.materia ? capitalizarTexto(horario.materia) : '' }} ({{ horario?.grado ? capitalizarTexto(horario.grado) : '' }} {{ horario?.seccion }})
      </p>
    </div>

    <div class="row g-3">
      <div class="col-md-4">
        <label class="etiqueta-campo form-label">Día <span class="text-danger">*</span></label>
        <select v-model="form.dia" class="form-select">
          <option v-for="dia in DIAS" :key="dia" :value="dia">{{ dia }}</option>
        </select>
      </div>
      <div class="col-md-4">
        <label class="etiqueta-campo form-label">Hora Inicio <span class="text-danger">*</span></label>
        <input v-model="form.horaInicio" type="time" class="form-control" />
      </div>
      <div class="col-md-4">
        <label class="etiqueta-campo form-label">Hora Fin <span class="text-danger">*</span></label>
        <input v-model="form.horaFin" type="time" class="form-control" />
      </div>
    </div>
    <div v-if="horaInvalida" class="form-text text-danger">La hora fin debe ser mayor a la hora inicio.</div>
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
