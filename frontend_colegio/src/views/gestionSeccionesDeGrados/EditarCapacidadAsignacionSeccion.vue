<script setup lang="ts">
import { reactive, watch } from 'vue';
import ModalBase from '@/components/modales/ModalBase.vue';
import { cerrarModal } from '@/utils/modal';
import type { AsignacionSeccion, DatosEdicionCapacidad } from './tipos';

const props = withDefaults(
  defineProps<{
    asignacion: AsignacionSeccion | null;
    guardando?: boolean;
    error?: string | null;
  }>(),
  {
    guardando: false,
    error: null,
  },
);

const emit = defineEmits<{
  guardar: [datos: DatosEdicionCapacidad];
}>();

const form = reactive({
  capacidad: null as number | null,
  motivo: '',
});

// Igual que EditarPrecioInscripcion.vue: se rellena cuando cambia la prop
// (la fila elegida en la tabla), no al abrir el modal.
watch(
  () => props.asignacion,
  (asignacion) => {
    form.capacidad = asignacion?.capacidad ?? null;
    form.motivo = '';
  },
  { immediate: true },
);

// Cambiar la capacidad exige un motivo que queda en la bitácora; sin cambio no hay nada que guardar.
function puedeGuardar(): boolean {
  return (
    !!props.asignacion &&
    !!form.capacidad &&
    form.capacidad > 0 &&
    form.capacidad !== props.asignacion.capacidad &&
    !!form.motivo.trim()
  );
}

function guardar() {
  if (!props.asignacion || !form.capacidad || !puedeGuardar()) return;
  emit('guardar', {
    id_grado_seccion: props.asignacion.id_grado_seccion,
    capacidad: Number(form.capacidad),
    motivo: form.motivo.trim(),
  });
}

function cerrar() {
  cerrarModal('modalEditarCapacidadAsignacionSeccion');
}

defineExpose({ cerrar });
</script>

<template>
  <ModalBase
    id="modalEditarCapacidadAsignacionSeccion"
    icono="bi-pencil-square"
    titulo="Editar Capacidad"
    texto-guardar="Guardar Cambios"
    :error="error"
    :guardando="guardando"
    :deshabilitar-guardar="!puedeGuardar()"
    @guardar="guardar"
  >
    <div class="mb-3">
      <label class="etiqueta-campo form-label">Grado</label>
      <input type="text" class="form-control" :value="asignacion?.grado ?? ''" disabled />
    </div>

    <div class="mb-3">
      <label class="etiqueta-campo form-label">Sección</label>
      <input type="text" class="form-control" :value="asignacion?.seccion ?? ''" disabled />
    </div>

    <div class="mb-3">
      <label class="etiqueta-campo form-label">Capacidad <span class="text-danger">*</span></label>
      <input v-model.number="form.capacidad" type="number" min="1" class="form-control" />
    </div>

    <div class="mb-3">
      <label class="etiqueta-campo form-label">Motivo del cambio <span class="text-danger">*</span></label>
      <textarea
        v-model="form.motivo"
        class="form-control"
        rows="2"
        maxlength="500"
        placeholder="Ej. se amplió el aula para recibir más alumnos"
        autocomplete="off"
      ></textarea>
      <div class="form-text">Queda registro de este motivo y de quién cambió la capacidad.</div>
    </div>
  </ModalBase>
</template>

<style scoped>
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
