<script setup lang="ts">
import { computed, reactive, watch } from 'vue';
import ModalBase from '@/components/modales/ModalBase.vue';
import type { DatosCambioSeccion, Inscripcion, SeccionParaInscripcion } from './tipos';
import { cerrarModal } from '@/utils/modal';
import { crearBuscadorListado } from '@/utils/buscadorListado';
import { fechaLocalHoy } from '@/utils/fechaLocal';
import CampoAutocompletado from '@/components/camposInformacion/CampoAutocompletado.vue';

const props = withDefaults(
  defineProps<{
    inscripcion: Inscripcion | null;
    seccionesDisponibles?: SeccionParaInscripcion[];
    guardando?: boolean;
    error?: string | null;
  }>(),
  {
    seccionesDisponibles: () => [],
    guardando: false,
    error: null,
  },
);

const emit = defineEmits<{
  guardar: [datos: DatosCambioSeccion];
}>();

const form = reactive({
  motivo: '',
  fechaTraslado: fechaLocalHoy(),
});

function textoSeccion(seccion: SeccionParaInscripcion) {
  return `${seccion.grado} — ${seccion.nombre}`;
}

const {
  textoBuscado: textoSeccionBuscado,
  idElegido: idSeccionElegido,
  opcionesFiltradas: seccionesFiltradas,
  limpiar: limpiarBusquedaSeccion,
} = crearBuscadorListado(
  computed(() => props.seccionesDisponibles),
  (s) => s.id_grado_seccion,
  textoSeccion,
);

// Cada vez que se abre el modal para una inscripción distinta, el buscador y el
// formulario arrancan limpios: obliga a elegir explícitamente la nueva sección en vez
// de arrastrar la anterior por error, y la fecha vuelve a tomar el día de hoy.
watch(
  () => props.inscripcion,
  () => {
    limpiarBusquedaSeccion();
    form.motivo = '';
    form.fechaTraslado = fechaLocalHoy();
  },
);

const seccionSinCambios = computed(
  () => !!idSeccionElegido.value && idSeccionElegido.value === props.inscripcion?.id_grado_seccion,
);

function guardar() {
  if (
    !props.inscripcion ||
    !idSeccionElegido.value ||
    seccionSinCambios.value ||
    !form.fechaTraslado ||
    !form.motivo.trim()
  ) {
    return;
  }
  emit('guardar', {
    id_inscripcion: props.inscripcion.id_inscripcion,
    id_grado_seccion: idSeccionElegido.value,
    motivo: form.motivo.trim(),
    fecha_traslado: form.fechaTraslado,
  });
}

function cerrar() {
  cerrarModal('modalEditarTrasladoInscripcion');
}

defineExpose({ cerrar });
</script>

<template>
  <ModalBase
    id="modalEditarTrasladoInscripcion"
    icono="bi-arrow-left-right"
    titulo="Cambiar de Sección"
    texto-guardar="Guardar Cambio"
    :error="error"
    :guardando="guardando"
    :deshabilitar-guardar="!idSeccionElegido || seccionSinCambios || !form.fechaTraslado || !form.motivo.trim()"
    @guardar="guardar"
  >
    <div class="mb-3">
      <label class="etiqueta-campo form-label">Alumno</label>
      <p class="form-control-plaintext fw-semibold text-dark mb-0">{{ inscripcion?.alumno }}</p>
    </div>

    <div class="mb-3">
      <label class="etiqueta-campo form-label">Sección Actual</label>
      <p class="form-control-plaintext text-dark mb-0">{{ inscripcion?.grado }} — {{ inscripcion?.seccion }}</p>
    </div>

    <div class="mb-3">
      <label class="etiqueta-campo form-label">Nueva Sección <span class="text-danger">*</span></label>
      <CampoAutocompletado
        v-model="textoSeccionBuscado"
        :opciones="seccionesFiltradas"
        :obtener-texto="textoSeccion"
        placeholder="Escribe para buscar la nueva sección…"
        @seleccionar="textoSeccionBuscado = textoSeccion($event)"
      />
      <div v-if="seccionSinCambios" class="form-text text-danger">
        Esa es la sección en la que ya está el alumno; elige una distinta para trasladarlo.
      </div>
    </div>

    <div class="mb-3">
      <label class="etiqueta-campo form-label">Motivo del traslado <span class="text-danger">*</span></label>
      <textarea
        v-model="form.motivo"
        class="form-control"
        rows="2"
        maxlength="255"
        placeholder="Ej. el encargado solicitó el cambio de sección…"
        autocomplete="off"
      ></textarea>
      <div class="form-text">Queda registrado en el historial de traslados y en la bitácora.</div>
    </div>

    <div class="mb-3">
      <label class="etiqueta-campo form-label">Fecha del Traslado <span class="text-danger">*</span></label>
      <input v-model="form.fechaTraslado" type="date" class="form-control" />
      <div class="form-text">
        Se prellena con la fecha de hoy; cámbiala solo si estás registrando un traslado de un día
        distinto.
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
