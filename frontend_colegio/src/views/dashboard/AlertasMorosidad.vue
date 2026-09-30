<script setup lang="ts">
import { NOMBRES_MESES } from '@/utils/meses';
import { capitalizarTexto } from '@/utils/capitalizarTexto';
import type { AlumnoMoroso } from './tipos';

const props = defineProps<{
  mes: number;
  anio: number;
  alumnos: AlumnoMoroso[];
}>();
</script>

<template>
  <div>
    <div class="d-flex align-items-center justify-content-between mb-2">
      <span class="fw-semibold text-dark">Morosidad</span>
      <span class="badge rounded-pill bg-danger-subtle text-danger">{{ alumnos.length }}</span>
    </div>
    <div class="text-secondary small mb-2">
      Alumnos que aún deben la mensualidad de {{ NOMBRES_MESES[mes - 1] }} {{ anio }}
    </div>
    <div v-if="alumnos.length === 0" class="text-center text-secondary small py-2">
      Nadie debe la mensualidad del mes anterior.
    </div>
    <ul v-else class="list-group list-group-flush lista-morosidad">
      <li v-for="(alumno, indice) in alumnos" :key="indice" class="list-group-item px-0 py-1 small">
        <span class="fw-semibold text-dark">{{ alumno.alumno }}</span>
        <span class="text-secondary"> — {{ capitalizarTexto(alumno.grado) }} "{{ alumno.seccion }}"</span>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.lista-morosidad {
  max-height: 180px;
  overflow-y: auto;
}
</style>
