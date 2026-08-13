<script setup lang="ts">
import { computed, reactive } from 'vue';
import type { DatosAsignarIndividual, GradoDisponible, MateriaDeGrado, SeccionDisponible } from './tipos';

const props = withDefaults(
  defineProps<{
    grados: GradoDisponible[];
    secciones: SeccionDisponible[];
    materiasDelGrado: MateriaDeGrado[];
    guardando?: boolean;
  }>(),
  { guardando: false },
);

const emit = defineEmits<{
  'cambiar-grado': [idGrado: number];
  guardar: [datos: DatosAsignarIndividual];
}>();

const form = reactive({
  idGrado: null as number | null,
  idSeccion: null as number | null,
  idMateria: null as number | null,
});

const seccionesDelGrado = computed(() => props.secciones.filter((s) => s.id_grado === form.idGrado));

function onCambiarGrado() {
  form.idSeccion = null;
  form.idMateria = null;
  if (form.idGrado) {
    emit('cambiar-grado', form.idGrado);
  }
}

function guardar() {
  if (!form.idMateria || !form.idGrado || !form.idSeccion) {
    return;
  }
  emit('guardar', { id_materia: form.idMateria, id_grado: form.idGrado, id_seccion: form.idSeccion });
}
</script>

<template>
  <div class="row g-2 align-items-end">
    <div class="col-md-4">
      <label class="etiqueta-campo form-label">Grado</label>
      <select v-model="form.idGrado" class="form-select" @change="onCambiarGrado">
        <option :value="null" disabled>Selecciona un grado…</option>
        <option v-for="grado in grados" :key="grado.id_grado" :value="grado.id_grado">
          {{ grado.nombre }}
        </option>
      </select>
    </div>
    <div class="col-md-4">
      <label class="etiqueta-campo form-label">Sección</label>
      <select v-model="form.idSeccion" class="form-select" :disabled="!form.idGrado">
        <option :value="null" disabled>Selecciona una sección…</option>
        <option v-for="seccion in seccionesDelGrado" :key="seccion.id_seccion" :value="seccion.id_seccion">
          {{ seccion.nombre }}
        </option>
      </select>
    </div>
    <div class="col-md-4">
      <label class="etiqueta-campo form-label">Materia</label>
      <select v-model="form.idMateria" class="form-select" :disabled="!form.idGrado">
        <option :value="null" disabled>
          {{ form.idGrado ? 'Selecciona una materia…' : 'Primero selecciona un grado…' }}
        </option>
        <option v-for="materia in materiasDelGrado" :key="materia.id_materia" :value="materia.id_materia">
          {{ materia.nombre }}
        </option>
      </select>
      <div v-if="form.idGrado && materiasDelGrado.length === 0" class="form-text">
        Este grado no tiene materias vinculadas.
      </div>
    </div>
  </div>
  <div class="text-end mt-2">
    <button
      type="button"
      class="btn btn-primary"
      :disabled="!form.idMateria || !form.idSeccion || guardando"
      @click="guardar"
    >
      {{ guardando ? 'Asignando…' : 'Asignar' }}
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
