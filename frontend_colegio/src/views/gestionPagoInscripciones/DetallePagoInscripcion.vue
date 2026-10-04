<script setup lang="ts">
import ModalBase from '@/components/modales/ModalBase.vue';
import { formatearFecha } from '@/utils/formatearFecha';
import { capitalizarTexto } from '@/utils/capitalizarTexto';
import type { PagoInscripcionConDetalle } from './tipos';

withDefaults(
  defineProps<{
    pago: PagoInscripcionConDetalle | null;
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
    id="modalDetallePagoInscripcion"
    icono="bi-credit-card"
    titulo="Detalle de Pago de Inscripción"
    tamano="grande"
    :error="error"
    ocultar-accion-guardar
  >
    <div v-if="pago" class="mb-3">
      <span class="fw-semibold text-dark">{{ pago.encargado }}</span>
      <span class="text-secondary">
        · Comprobante: {{ pago.numero_comprobante }} · Fecha: {{ formatearFecha(pago.fecha) }} · Ciclo:
        {{ pago.ciclo_descripcion || pago.ciclo_anio }}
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
            <th>Grado</th>
            <th class="text-end">Monto Base</th>
            <th class="text-end">Desc. Pronto Pago</th>
            <th class="text-end">Desc. Adicional</th>
            <th>Motivo</th>
            <th class="text-end">Subtotal</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="fila in pago.detalle" :key="fila.id_detalle">
            <td class="fw-semibold text-dark">{{ fila.alumno }}</td>
            <td>{{ capitalizarTexto(fila.grado) }}</td>
            <td class="text-end">Q{{ Number(fila.monto_base).toFixed(2) }}</td>
            <td class="text-end">Q{{ Number(fila.desc_pronto_pago).toFixed(2) }}</td>
            <td class="text-end">Q{{ Number(fila.descuento_adicional).toFixed(2) }}</td>
            <td class="text-secondary small">{{ fila.motivo_descuento || '—' }}</td>
            <td class="text-end">Q{{ Number(fila.subtotal).toFixed(2) }}</td>
          </tr>
        </tbody>
        <tfoot>
          <tr>
            <td colspan="6" class="text-end fw-semibold">Total</td>
            <td class="text-end fw-semibold">Q{{ Number(pago.total).toFixed(2) }}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  </ModalBase>
</template>
