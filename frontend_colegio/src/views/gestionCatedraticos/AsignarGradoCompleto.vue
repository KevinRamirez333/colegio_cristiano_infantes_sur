<script setup lang="ts">
import { computed, reactive } from 'vue';
import type { Catedratico, DatosAsignarGrado, GradoDisponible, SeccionDisponible } from './tipos';
import { etiquetaGrado, ordenarGrados } from '@/utils/ordenGrados';

const props = withDefaults(
  defineProps<{
    catedratico: Catedratico | null;
    grados: GradoDisponible[];
    secciones: SeccionDisponible[];
    guardando?: boolean;
  }>(),
  { guardando: false },
);

const emit = defineEmits<{
  guardar: [datos: DatosAsignarGrado];
}>();

const form = reactive({
  idGrado: null as number | null,
  idSeccion: null as number | null,
});

// Mismo orden que el resto del sistema: de mayor a menor nivel académico y, dentro de
// Básico/Primaria, de grado más alto a más bajo (ver utils/ordenGrados.ts).
const gradosOrdenados = computed(() => ordenarGrados(props.grados));

const seccionesDelGrado = computed(() => props.secciones.filter((s) => s.id_grado === form.idGrado));

function onCambiarGrado() {
  form.idSeccion = null;
}

function guardar() {
  if (!form.idGrado || !form.idSeccion) {
    return;
  }
  emit('guardar', { id_grado: form.idGrado, id_seccion: form.idSeccion });
}
</script>

<template>
  <p class="form-text">
    Se asignarán todas las materias de este grado y sección a
    <strong>{{ catedratico?.nombre }} {{ catedratico?.apellido }}</strong>. Las materias que ya tengan otro
    catedrático activo no se modificarán.
  </p>
  <div class="row g-2 align-items-end">
    <div class="col-md-6">
      <label class="etiqueta-campo form-label">Grado</label>
      <select v-model="form.idGrado" class="form-select" @change="onCambiarGrado">
        <option :value="null" disabled>Selecciona un grado…</option>
        <option v-for="grado in gradosOrdenados" :key="grado.id_grado" :value="grado.id_grado">
          {{ etiquetaGrado(grado) }}
        </option>
      </select>
    </div>
    <div class="col-md-6">
      <label class="etiqueta-campo form-label">Sección</label>
      <select v-model="form.idSeccion" class="form-select" :disabled="!form.idGrado">
        <option :value="null" disabled>Selecciona una sección…</option>
        <option v-for="seccion in seccionesDelGrado" :key="seccion.id_seccion" :value="seccion.id_seccion">
          {{ seccion.nombre }}
        </option>
      </select>
    </div>
  </div>
  <div class="text-end mt-2">
    <button
      type="button"
      class="btn btn-primary"
      :disabled="!form.idGrado || !form.idSeccion || guardando"
      @click="guardar"
    >
      {{ guardando ? 'Asignando…' : 'Asignar grado completo' }}
    </button>
  </div>
</template>

<style scoped>
.etiqueta-campo {
  font-size: 0.76rem;
  font-weight: 600;
  color: var(--bs-dark);
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.btn-primary {
  --bs-btn-bg: var(--bs-primary);
  --bs-btn-border-color: var(--bs-primary);
  --bs-btn-hover-bg: var(--bs-dark);
  --bs-btn-hover-border-color: var(--bs-dark);
}

.form-select:focus {
  border-color: var(--bs-primary);
  box-shadow: 0 0 0 0.25rem rgba(var(--bs-primary-rgb), 0.15);
}
</style>
