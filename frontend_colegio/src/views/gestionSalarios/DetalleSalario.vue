<script setup lang="ts">
import ModalBase from '@/components/modales/ModalBase.vue';
import { NOMBRES_MESES } from '@/utils/meses';
import type { PlanillaConDetalle } from './tipos';

withDefaults(
  defineProps<{
    planilla: PlanillaConDetalle | null;
    cargando?: boolean;
    error?: string | null;
  }>(),
  {
    cargando: false,
    error: null,
  },
);
</script>

<template>
  <ModalBase
    id="modalDetalleSalario"
    icono="bi-cash-coin"
    titulo="Detalle de Planilla"
    tamano="grande"
    :error="error"
    ocultar-accion-guardar
  >
    <div v-if="planilla" class="mb-3">
      <span class="fw-semibold text-dark">{{ NOMBRES_MESES[planilla.mes - 1] }} {{ planilla.ciclo_anio }}</span>
      <span class="text-secondary"> · Fecha de pago: {{ String(planilla.fecha_pago).slice(0, 10) }}</span>
    </div>

    <div v-if="cargando" class="text-center text-secondary py-4">Cargando detalle…</div>
    <div v-else-if="!planilla || planilla.detalle.length === 0" class="text-center text-secondary py-4">
      Esta planilla no tiene empleados registrados.
    </div>
    <div v-else class="table-responsive">
      <table class="table table-sm table-hover align-middle mb-0">
        <thead>
          <tr>
            <th>Empleado</th>
            <th class="text-end">Salario Base</th>
            <th class="text-end">Adelantos</th>
            <th class="text-end">Salario Líquido</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="fila in planilla.detalle" :key="fila.id_detalle">
            <td class="fw-semibold text-dark">{{ fila.nombre }} {{ fila.apellido }}</td>
            <td class="text-end">Q{{ Number(fila.salario_base).toFixed(2) }}</td>
            <td class="text-end">Q{{ Number(fila.adelantos).toFixed(2) }}</td>
            <td class="text-end">Q{{ Number(fila.salario_liquido).toFixed(2) }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </ModalBase>
</template>
