<script setup lang="ts">
import ModalBase from '@/components/modales/ModalBase.vue';
import { formatearFecha } from '@/utils/formatearFecha';
import { capitalizarTexto } from '@/utils/capitalizarTexto';
import type { PagoUniformeConDetalle } from './tipos';

withDefaults(
  defineProps<{
    pago: PagoUniformeConDetalle | null;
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
    id="modalDetallePagoUniforme"
    icono="bi-bag"
    titulo="Detalle de Pago de Uniformes"
    tamano="grande"
    :error="error"
    ocultar-accion-guardar
  >
    <div v-if="pago" class="mb-3">
      <span class="fw-semibold text-dark">{{ pago.encargado }}</span>
      <span class="text-secondary">
        · Fecha: {{ formatearFecha(pago.fecha) }} · Ciclo: {{ pago.ciclo_anio }}
      </span>
    </div>

    <div v-if="cargando" class="text-center text-secondary py-4">Cargando detalle…</div>
    <div v-else-if="!pago || pago.detalle.length === 0" class="text-center text-secondary py-4">
      Este pago no tiene líneas registradas.
    </div>
    <div v-else class="table-responsive">
      <table class="table table-sm table-hover align-middle mb-0">
        <thead>
          <tr>
            <th>Alumno</th>
            <th>Uniforme</th>
            <th>Talla</th>
            <th class="text-end">Cantidad</th>
            <th class="text-end">Precio Unitario</th>
            <th class="text-end">Subtotal</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="fila in pago.detalle" :key="fila.id_detalle">
            <td class="fw-semibold text-dark">{{ fila.alumno }}</td>
            <td>{{ capitalizarTexto(fila.uniforme) }}</td>
            <td>{{ fila.talla }}</td>
            <td class="text-end">{{ fila.cantidad }}</td>
            <td class="text-end">Q{{ Number(fila.precio_unitario).toFixed(2) }}</td>
            <td class="text-end">Q{{ Number(fila.subtotal).toFixed(2) }}</td>
          </tr>
        </tbody>
        <tfoot>
          <tr>
            <td colspan="5" class="text-end fw-semibold">Total</td>
            <td class="text-end fw-semibold">Q{{ Number(pago.total).toFixed(2) }}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  </ModalBase>
</template>
