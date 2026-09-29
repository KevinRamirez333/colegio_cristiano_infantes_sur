<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive } from 'vue';
import ModalBase from '@/components/modales/ModalBase.vue';
import { cerrarModal } from '@/utils/modal';
import { etiquetaGrado, type GradoOrdenable } from '@/utils/ordenGrados';
import type { AsignacionSeccion, DatosNuevaAsignacionSeccion, SeccionDisponible } from './tipos';

// `grados` llega ya remapeado y ordenado desde GestionSeccionesDeGrados.vue (id_grado +
// GradoOrdenable), para mostrar "Grado - Nivel" en el <select> y así distinguir grados
// entre niveles (mismo patrón que el resto de selectores de grado del proyecto).
type GradoOpcion = GradoOrdenable & { id_grado: number };

const props = withDefaults(
  defineProps<{
    grados?: GradoOpcion[];
    secciones?: SeccionDisponible[];
    vinculadas?: AsignacionSeccion[];
    guardando?: boolean;
    error?: string | null;
  }>(),
  {
    grados: () => [],
    secciones: () => [],
    vinculadas: () => [],
    guardando: false,
    error: null,
  },
);

const emit = defineEmits<{
  guardar: [datos: DatosNuevaAsignacionSeccion];
}>();

const form = reactive({
  idGrado: null as number | null,
  idSeccion: null as number | null,
  capacidad: null as number | null,
});

function limpiarFormulario() {
  form.idGrado = null;
  form.idSeccion = null;
  form.capacidad = null;
}

// Evita vincular dos veces la misma sección al mismo grado en este ciclo (el
// backend también lo valida, esto solo ahorra el viaje al servidor).
const yaVinculada = computed(
  () => form.idGrado !== null && props.vinculadas.some((v) => v.id_grado === form.idGrado && v.id_seccion === form.idSeccion),
);

function puedeGuardar(): boolean {
  return (
    form.idGrado !== null &&
    form.idSeccion !== null &&
    !!form.capacidad &&
    form.capacidad > 0 &&
    !yaVinculada.value
  );
}

function guardar() {
  if (!puedeGuardar()) return;
  emit('guardar', {
    id_grado: form.idGrado as number,
    id_seccion: form.idSeccion as number,
    capacidad: Number(form.capacidad),
  });
}

function cerrar() {
  cerrarModal('modalCrearAsignacionSeccion');
}

let elementoModal: HTMLElement | null = null;
onMounted(() => {
  elementoModal = document.getElementById('modalCrearAsignacionSeccion');
  elementoModal?.addEventListener('show.bs.modal', limpiarFormulario);
});
onUnmounted(() => {
  elementoModal?.removeEventListener('show.bs.modal', limpiarFormulario);
});

defineExpose({ cerrar });
</script>

<template>
  <ModalBase
    id="modalCrearAsignacionSeccion"
    icono="bi-diagram-2"
    titulo="Vincular Sección a un Grado"
    texto-guardar="Guardar"
    :error="error"
    :guardando="guardando"
    :deshabilitar-guardar="!puedeGuardar()"
    @guardar="guardar"
  >
    <div class="mb-3">
      <label class="etiqueta-campo form-label">Grado <span class="text-danger">*</span></label>
      <select v-model.number="form.idGrado" class="form-select">
        <option :value="null" disabled>Selecciona un grado…</option>
        <option v-for="grado in grados" :key="grado.id_grado" :value="grado.id_grado">
          {{ etiquetaGrado(grado) }}
        </option>
      </select>
    </div>

    <div class="mb-3">
      <label class="etiqueta-campo form-label">Sección <span class="text-danger">*</span></label>
      <select v-model.number="form.idSeccion" class="form-select">
        <option :value="null" disabled>Selecciona una sección…</option>
        <option v-for="seccion in secciones" :key="seccion.id_seccion" :value="seccion.id_seccion">
          {{ seccion.nombre }}
        </option>
      </select>
      <div v-if="yaVinculada" class="form-text text-danger">
        Ese grado ya tiene vinculada esa sección en este ciclo.
      </div>
    </div>

    <div class="mb-3">
      <label class="etiqueta-campo form-label">Capacidad <span class="text-danger">*</span></label>
      <input v-model.number="form.capacidad" type="number" min="1" class="form-control" placeholder="30" />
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
