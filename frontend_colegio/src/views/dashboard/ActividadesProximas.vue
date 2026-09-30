<script setup lang="ts">
import { formatearFecha } from '@/utils/formatearFecha';
import type { ActividadProxima } from './tipos';

defineProps<{
  actividades: ActividadProxima[];
}>();
</script>

<template>
  <div class="card shadow-sm h-100">
    <div class="card-body">
      <div class="fw-semibold text-dark mb-2">Actividades Próximas</div>
      <div v-if="actividades.length === 0" class="text-center text-secondary small py-3">
        No hay actividades programadas próximamente.
      </div>
      <ul v-else class="list-group list-group-flush">
        <li
          v-for="actividad in actividades"
          :key="actividad.id_actividad"
          class="list-group-item px-0 py-2 small d-flex justify-content-between align-items-center"
        >
          <span class="fw-semibold text-dark">{{ actividad.nombre }}</span>
          <span class="text-secondary text-nowrap ms-2">
            {{ actividad.fecha_actividad ? formatearFecha(actividad.fecha_actividad) : 'Sin fecha' }}
          </span>
        </li>
      </ul>
    </div>
  </div>
</template>
