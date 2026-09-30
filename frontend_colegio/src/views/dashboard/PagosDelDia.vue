<script setup lang="ts">
import type { PagoDelDia } from './tipos';

defineProps<{
  pagos: PagoDelDia[];
}>();
</script>

<template>
  <div>
    <div class="d-flex align-items-center justify-content-between mb-2">
      <span class="fw-semibold text-dark">Pagos de Hoy</span>
      <span class="badge rounded-pill bg-success-subtle text-success">{{ pagos.length }}</span>
    </div>
    <div v-if="pagos.length === 0" class="text-center text-secondary small py-2">
      Todavía no se ha registrado ningún pago hoy.
    </div>
    <ul v-else class="list-group list-group-flush lista-pagos">
      <li
        v-for="(pago, indice) in pagos"
        :key="indice"
        class="list-group-item px-0 py-1 small d-flex justify-content-between"
      >
        <span>
          <span class="fw-semibold text-dark">{{ pago.encargado }}</span>
          <span class="text-secondary"> — {{ pago.concepto }}</span>
        </span>
        <span class="text-dark">Q{{ Number(pago.monto).toFixed(2) }}</span>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.lista-pagos {
  max-height: 180px;
  overflow-y: auto;
}
</style>
