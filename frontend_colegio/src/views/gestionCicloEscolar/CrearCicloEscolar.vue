<script setup lang="ts">
import { onMounted, onUnmounted, reactive } from 'vue';
import ModalBase from '@/components/modales/ModalBase.vue';
import type { DatosNuevoCicloEscolar } from './tipos';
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
  guardar: [datos: DatosNuevoCicloEscolar];
}>();

const form = reactive({
  anio: null as number | null,
  descripcion: '',
  fechaInicio: '',
  fechaFin: '',
});

function limpiarFormulario() {
  form.anio = null;
  form.descripcion = '';
  form.fechaInicio = '';
  form.fechaFin = '';
}

function guardar() {
  emit('guardar', {
    anio: form.anio,
    descripcion: form.descripcion,
    fecha_inicio: form.fechaInicio,
    fecha_fin: form.fechaFin,
  });
}

function cerrar() {
  cerrarModal('modalCrearCicloEscolar');
}

// Limpia los campos cada vez que se abre el modal, para que no arrastre
// los datos del ciclo creado en la apertura anterior.
let elementoModal: HTMLElement | null = null;
onMounted(() => {
  elementoModal = document.getElementById('modalCrearCicloEscolar');
  elementoModal?.addEventListener('show.bs.modal', limpiarFormulario);
});
onUnmounted(() => {
  elementoModal?.removeEventListener('show.bs.modal', limpiarFormulario);
});

defineExpose({ cerrar });
</script>

<template>
  <ModalBase
    id="modalCrearCicloEscolar"
    icono="bi-calendar-range"
    titulo="Crear Nuevo Ciclo Escolar"
    texto-guardar="Guardar Ciclo"
    :error="error"
    :guardando="guardando"
    @guardar="guardar"
  >
    <div class="row g-3">
      <div class="col-md-4">
        <label class="etiqueta-campo form-label">Año <span class="text-danger">*</span></label>
        <input v-model.number="form.anio" type="number" class="form-control" placeholder="ej: 2026" />
      </div>
      <div class="col-md-8">
        <label class="etiqueta-campo form-label">Descripción</label>
        <input v-model="form.descripcion" type="text" class="form-control" placeholder="ej: Ciclo lectivo 2026" />
      </div>

      <div class="col-md-6">
        <label class="etiqueta-campo form-label">Fecha de Inicio <span class="text-danger">*</span></label>
        <input v-model="form.fechaInicio" type="date" class="form-control" />
      </div>
      <div class="col-md-6">
        <label class="etiqueta-campo form-label">Fecha de Fin <span class="text-danger">*</span></label>
        <input v-model="form.fechaFin" type="date" class="form-control" />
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
