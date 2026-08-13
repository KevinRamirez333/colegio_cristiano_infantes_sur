<script setup lang="ts">
import { reactive } from 'vue';
import type { Catedratico, DatosAsignarMateria, MateriaDisponible } from './tipos';

const props = withDefaults(
  defineProps<{
    catedratico: Catedratico | null;
    materias: MateriaDisponible[];
    guardando?: boolean;
  }>(),
  { guardando: false },
);

const emit = defineEmits<{
  guardar: [datos: DatosAsignarMateria];
}>();

const form = reactive({
  idMateria: null as number | null,
});

function guardar() {
  if (!form.idMateria) {
    return;
  }
  emit('guardar', { id_materia: form.idMateria });
}
</script>

<template>
  <p class="form-text">
    Se asignará esta materia a <strong>{{ catedratico?.nombre }} {{ catedratico?.apellido }}</strong> en todos
    los grados y secciones donde esté activa. Las clases que ya tengan otro catedrático activo no se
    modificarán.
  </p>
  <div class="row g-2 align-items-end">
    <div class="col-md-8">
      <label class="etiqueta-campo form-label">Materia</label>
      <select v-model="form.idMateria" class="form-select">
        <option :value="null" disabled>Selecciona una materia…</option>
        <option v-for="materia in materias" :key="materia.id_materia" :value="materia.id_materia">
          {{ materia.nombre }}
        </option>
      </select>
    </div>
    <div class="col-md-4 text-md-end">
      <button type="button" class="btn btn-primary w-100" :disabled="!form.idMateria || guardando" @click="guardar">
        {{ guardando ? 'Asignando…' : 'Asignar en todos los grados' }}
      </button>
    </div>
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
