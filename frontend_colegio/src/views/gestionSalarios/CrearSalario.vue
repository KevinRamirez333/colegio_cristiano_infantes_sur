<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive } from 'vue';
import ModalBase from '@/components/modales/ModalBase.vue';
import { NOMBRES_MESES } from '@/utils/meses';
import type { CicloEscolarOpcion, DatosNuevaPlanilla } from './tipos';
import { cerrarModal } from '@/utils/modal';

const props = withDefaults(
  defineProps<{
    ciclos: CicloEscolarOpcion[];
    guardando?: boolean;
    error?: string | null;
  }>(),
  {
    guardando: false,
    error: null,
  },
);

const emit = defineEmits<{
  guardar: [datos: DatosNuevaPlanilla];
}>();

const form = reactive({
  id_ciclo: null as number | null,
  mes: null as number | null,
  fecha_pago: '',
});

// El año de la planilla no se pregunta aparte: se toma del ciclo escolar elegido,
// para no permitir una combinación inconsistente (p. ej. ciclo 2026 con año 2025).
const anioSeleccionado = computed(() => {
  const ciclo = props.ciclos.find((c) => c.id_ciclo === form.id_ciclo);
  return ciclo?.anio ?? null;
});

function limpiarFormulario() {
  form.id_ciclo = null;
  form.mes = null;
  form.fecha_pago = '';
}

function guardar() {
  emit('guardar', {
    id_ciclo: form.id_ciclo,
    mes: form.mes,
    anio: anioSeleccionado.value,
    fecha_pago: form.fecha_pago,
  });
}

function cerrar() {
  cerrarModal('modalCrearSalario');
}

// Limpia los campos cada vez que se abre el modal, para que no arrastre
// los datos de la planilla generada en la apertura anterior.
let elementoModal: HTMLElement | null = null;
onMounted(() => {
  elementoModal = document.getElementById('modalCrearSalario');
  elementoModal?.addEventListener('show.bs.modal', limpiarFormulario);
});
onUnmounted(() => {
  elementoModal?.removeEventListener('show.bs.modal', limpiarFormulario);
});

defineExpose({ cerrar });
</script>

<template>
  <ModalBase
    id="modalCrearSalario"
    icono="bi-cash-coin"
    titulo="Generar Planilla"
    texto-guardar="Generar Planilla"
    texto-guardando="Generando…"
    :error="error"
    :guardando="guardando"
    @guardar="guardar"
  >
    <div class="mb-3">
      <label class="etiqueta-campo form-label">Ciclo Escolar <span class="text-danger">*</span></label>
      <select v-model.number="form.id_ciclo" class="form-select">
        <option :value="null" disabled>Selecciona un ciclo…</option>
        <option v-for="ciclo in ciclos" :key="ciclo.id_ciclo" :value="ciclo.id_ciclo">
          {{ ciclo.anio }} ({{ ciclo.estado === 'activo' ? 'Activo' : 'Cerrado' }})
        </option>
      </select>
    </div>

    <div class="mb-3">
      <label class="etiqueta-campo form-label">Mes <span class="text-danger">*</span></label>
      <select v-model.number="form.mes" class="form-select">
        <option :value="null" disabled>Selecciona un mes…</option>
        <option v-for="(nombreMes, indice) in NOMBRES_MESES" :key="indice" :value="indice + 1">
          {{ nombreMes }}
        </option>
      </select>
    </div>

    <div class="mb-3">
      <label class="etiqueta-campo form-label">Año</label>
      <input
        :value="anioSeleccionado ?? 'Se toma del ciclo escolar'"
        type="text"
        class="form-control"
        disabled
      />
    </div>

    <div class="mb-3">
      <label class="etiqueta-campo form-label">Fecha de Pago <span class="text-danger">*</span></label>
      <input v-model="form.fecha_pago" type="date" class="form-control" />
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
