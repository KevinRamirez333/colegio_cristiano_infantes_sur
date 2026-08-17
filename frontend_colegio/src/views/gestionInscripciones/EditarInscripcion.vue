<script setup lang="ts">
import { computed, watch } from 'vue';
import ModalBase from '@/components/modales/ModalBase.vue';
import type { DatosCambioSeccion, Inscripcion, SeccionParaInscripcion } from './tipos';
import { cerrarModal } from '@/utils/modal';
import { crearBuscadorListado } from '@/utils/buscadorListado';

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
  (s) => s.id_seccion,
  textoSeccion,
);

// Cada vez que se abre el modal para una inscripción distinta, el buscador arranca
// vacío: obliga a elegir explícitamente la nueva sección en vez de arrastrar la
// anterior por error.
watch(
  () => props.inscripcion,
  () => limpiarBusquedaSeccion(),
);

const seccionSinCambios = computed(
  () => !!idSeccionElegido.value && idSeccionElegido.value === props.inscripcion?.id_seccion,
);

function guardar() {
  if (!props.inscripcion || !idSeccionElegido.value || seccionSinCambios.value) {
    return;
  }
  emit('guardar', {
    id_inscripcion: props.inscripcion.id_inscripcion,
    id_seccion: idSeccionElegido.value,
  });
}

function cerrar() {
  cerrarModal('modalEditarInscripcion');
}

defineExpose({ cerrar });
</script>

<template>
  <ModalBase
    id="modalEditarInscripcion"
    icono="bi-arrow-left-right"
    titulo="Cambiar de Sección"
    texto-guardar="Guardar Cambio"
    :error="error"
    :guardando="guardando"
    :deshabilitar-guardar="!idSeccionElegido || seccionSinCambios"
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
      <input
        v-model="textoSeccionBuscado"
        list="listaSeccionesCambio"
        type="text"
        class="form-control"
        placeholder="Escribe para buscar la nueva sección…"
        autocomplete="off"
      />
      <datalist id="listaSeccionesCambio">
        <option v-for="seccion in seccionesFiltradas" :key="seccion.id_seccion" :value="textoSeccion(seccion)" />
      </datalist>
      <div v-if="seccionSinCambios" class="form-text text-danger">
        Esa es la sección en la que ya está el alumno; elige una distinta para trasladarlo.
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
