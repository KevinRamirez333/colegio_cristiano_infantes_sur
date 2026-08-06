<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive } from 'vue';
import ModalBase from '@/components/modales/ModalBase.vue';
import type { CicloDisponible, DatosNuevaRecepcion } from './tipos';
import { cerrarModal } from '@/utils/modal';

const props = withDefaults(
  defineProps<{
    ciclos: CicloDisponible[];
    guardando?: boolean;
    error?: string | null;
  }>(),
  {
    guardando: false,
    error: null,
  },
);

const emit = defineEmits<{
  guardar: [datos: DatosNuevaRecepcion];
}>();

const form = reactive({
  idCiclo: null as number | null,
  semanaInicio: '',
  semanaFin: '',
});

// Solo puede haber un ciclo escolar activo a la vez (reabrir uno cierra
// automáticamente cualquier otro, ver Gestión de Ciclo Escolar), así que no hace
// falta que el usuario lo elija: se toma directo el único activo del catálogo.
const cicloActivo = computed(() => props.ciclos[0] ?? null);

function limpiarFormulario() {
  form.idCiclo = cicloActivo.value?.id_ciclo ?? null;
  form.semanaInicio = '';
  form.semanaFin = '';
}

function guardar() {
  emit('guardar', {
    id_ciclo: form.idCiclo,
    semana_inicio: form.semanaInicio,
    semana_fin: form.semanaFin,
  });
}

function cerrar() {
  cerrarModal('modalCrearRecepcion');
}

// Limpia los campos cada vez que se abre el modal, para que no arrastre
// los datos de la semana creada en la apertura anterior.
let elementoModal: HTMLElement | null = null;
onMounted(() => {
  elementoModal = document.getElementById('modalCrearRecepcion');
  elementoModal?.addEventListener('show.bs.modal', limpiarFormulario);
});
onUnmounted(() => {
  elementoModal?.removeEventListener('show.bs.modal', limpiarFormulario);
});

defineExpose({ cerrar });
</script>

<template>
  <ModalBase
    id="modalCrearRecepcion"
    icono="bi-door-open"
    titulo="Crear Semana de Recepción"
    texto-guardar="Guardar Semana"
    :error="error"
    :guardando="guardando"
    :deshabilitar-guardar="!cicloActivo"
    @guardar="guardar"
  >
    <div class="row g-3">
      <div class="col-12">
        <label class="etiqueta-campo form-label">Ciclo Escolar</label>
        <p v-if="cicloActivo" class="form-control-plaintext fw-semibold text-dark mb-0">{{ cicloActivo.anio }}</p>
        <p v-else class="text-danger small mb-0">
          No hay un ciclo escolar activo. Ve a Gestión de Ciclo Escolar para activar uno.
        </p>
      </div>

      <div class="col-md-6">
        <label class="etiqueta-campo form-label">Semana Inicio <span class="text-danger">*</span></label>
        <input v-model="form.semanaInicio" type="date" class="form-control" />
      </div>
      <div class="col-md-6">
        <label class="etiqueta-campo form-label">Semana Fin <span class="text-danger">*</span></label>
        <input v-model="form.semanaFin" type="date" class="form-control" />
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

.form-control:focus,
.form-select:focus {
  border-color: var(--bs-primary);
  box-shadow: 0 0 0 0.25rem rgba(var(--bs-primary-rgb), 0.15);
}
</style>
