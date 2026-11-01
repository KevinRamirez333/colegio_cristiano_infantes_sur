<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue';
import ModalBase from '@/components/modales/ModalBase.vue';
import CampoAutocompletado from '@/components/camposInformacion/CampoAutocompletado.vue';
import { cerrarModal } from '@/utils/modal';
import { crearBuscadorListado } from '@/utils/buscadorListado';
import { formatearFecha } from '@/utils/formatearFecha';
import type { FiltrosReporteRecepcion, RecepcionSemanal } from './tipos';

const props = withDefaults(
  defineProps<{
    // Semanas del ciclo activo (es lo que devuelve GET /recepciones). Las anuladas se
    // descartan aquí: no tienen un reporte que generar.
    recepciones: RecepcionSemanal[];
    guardando?: boolean;
    error?: string | null;
  }>(),
  {
    guardando: false,
    error: null,
  },
);

const emit = defineEmits<{
  generar: [filtros: FiltrosReporteRecepcion];
}>();

const semanasDisponibles = computed(() => props.recepciones.filter((r) => r.estado !== 'anulado'));

function textoSemana(semana: RecepcionSemanal) {
  return `${formatearFecha(semana.semana_inicio)} - ${formatearFecha(semana.semana_fin)}`;
}

const {
  textoBuscado: textoSemanaBuscado,
  idElegido: idSemanaElegida,
  opcionesFiltradas: semanasFiltradas,
  limpiar: limpiarBusquedaSemana,
} = crearBuscadorListado(semanasDisponibles, (s) => s.id_recepcion, textoSemana);

const intentoGuardar = ref(false);

const errorValidacion = computed(() => {
  if (!idSemanaElegida.value) return 'Selecciona una semana de la lista';
  return null;
});

const mensajeError = computed(() => props.error ?? (intentoGuardar.value ? errorValidacion.value : null));

function guardar() {
  intentoGuardar.value = true;
  if (errorValidacion.value) return;

  const semana = semanasDisponibles.value.find((s) => s.id_recepcion === idSemanaElegida.value);
  if (!semana) return;

  emit('generar', {
    idRecepcion: semana.id_recepcion,
    semanaInicio: semana.semana_inicio,
    semanaFin: semana.semana_fin,
  });
}

function cerrar() {
  cerrarModal('modalReporteRecepcion');
}

function limpiarFormulario() {
  limpiarBusquedaSemana();
  intentoGuardar.value = false;
}

let elementoModal: HTMLElement | null = null;
onMounted(() => {
  elementoModal = document.getElementById('modalReporteRecepcion');
  elementoModal?.addEventListener('show.bs.modal', limpiarFormulario);
});
onUnmounted(() => {
  elementoModal?.removeEventListener('show.bs.modal', limpiarFormulario);
});

defineExpose({ cerrar });
</script>

<template>
  <ModalBase
    id="modalReporteRecepcion"
    icono="bi-file-earmark-pdf"
    titulo="Reporte de Turnos de Recepción"
    texto-guardar="Generar Reporte"
    texto-guardando="Generando…"
    :error="mensajeError"
    :guardando="guardando"
    @guardar="guardar"
  >
    <div class="mb-3">
      <label class="etiqueta-campo form-label">Semana de Recepción <span class="text-danger">*</span></label>
      <CampoAutocompletado
        v-model="textoSemanaBuscado"
        :opciones="semanasFiltradas"
        :obtener-texto="textoSemana"
        :disabled="semanasDisponibles.length === 0"
        placeholder="Escribe o selecciona una semana…"
        @seleccionar="textoSemanaBuscado = textoSemana($event)"
      />
      <div class="form-text">
        <template v-if="semanasDisponibles.length === 0">
          No hay semanas de recepción disponibles en el ciclo activo.
        </template>
        <template v-else>Solo se muestran las semanas del ciclo escolar activo.</template>
      </div>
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

.form-control:focus,
.form-select:focus {
  border-color: var(--bs-primary);
  box-shadow: 0 0 0 0.25rem rgba(var(--bs-primary-rgb), 0.15);
}
</style>
