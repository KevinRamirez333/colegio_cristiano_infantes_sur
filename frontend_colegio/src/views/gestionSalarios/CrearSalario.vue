<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive, watch } from 'vue';
import ModalBase from '@/components/modales/ModalBase.vue';
import { NOMBRES_MESES } from '@/utils/meses';
import type { CicloEscolarOpcion, DatosNuevaPlanilla, Planilla } from './tipos';
import { cerrarModal } from '@/utils/modal';

const props = withDefaults(
  defineProps<{
    ciclos: CicloEscolarOpcion[];
    // Planillas del ciclo activo (es lo que devuelve GET /planillas): sirven para saber qué mes toca.
    planillas: Planilla[];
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

// Las planillas se generan en orden (enero y luego siempre el mes siguiente a la última activa).
// Solo se conoce con certeza para el ciclo activo, que es el único cuyas planillas se cargan;
// para otro ciclo vale null y el backend es quien valida el orden.
const mesSiguiente = computed(() => {
  const ciclo = props.ciclos.find((c) => c.id_ciclo === form.id_ciclo);
  if (!ciclo || ciclo.estado !== 'activo') {
    return null;
  }
  const mesesActivos = props.planillas
    .filter((p) => p.id_ciclo === ciclo.id_ciclo && p.estado === 'activo')
    .map((p) => p.mes);
  return (mesesActivos.length > 0 ? Math.max(...mesesActivos) : 0) + 1;
});

watch(mesSiguiente, (mes) => {
  form.mes = mes !== null && mes <= 12 ? mes : null;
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
        <option
          v-for="(nombreMes, indice) in NOMBRES_MESES"
          :key="indice"
          :value="indice + 1"
          :disabled="mesSiguiente !== null && indice + 1 !== mesSiguiente"
        >
          {{ nombreMes }}
        </option>
      </select>
      <div v-if="mesSiguiente !== null" class="form-text">
        {{
          mesSiguiente > 12
            ? 'Ya se generaron las planillas de todos los meses de este ciclo.'
            : 'Las planillas se generan en orden: solo se puede generar el mes siguiente.'
        }}
      </div>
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
