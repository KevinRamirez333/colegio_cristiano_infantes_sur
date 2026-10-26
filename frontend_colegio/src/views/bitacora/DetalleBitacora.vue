<script setup lang="ts">
import { computed } from 'vue';
import ModalBase from '@/components/modales/ModalBase.vue';
import { formatearFechaHora } from '@/utils/formatearFecha';
import { CLASE_ACCION, ETIQUETA_ACCION, formatearValorBitacora, nombreCampoLegible } from './presentacion';
import type { CambioBitacora, RegistroBitacora } from './tipos';

const props = defineProps<{
  registro: RegistroBitacora | null;
}>();

// En UPDATE y ANULACION hay "antes" y "después" (la anulación guarda el estado previo),
// así que se muestra la comparativa. En INSERT solo existen los datos del registro creado,
// y se listan sin columna "Antes". Los campos salen de la unión de ambas claves, porque en
// un UPDATE solo se guardan los campos que cambiaron.
const mostrarComparativa = computed(
  () => props.registro?.accion === 'UPDATE' || props.registro?.accion === 'ANULACION',
);

const cambios = computed<CambioBitacora[]>(() => {
  const registro = props.registro;
  if (!registro) return [];

  const anteriores = registro.datos_anteriores ?? {};
  const nuevos = registro.datos_nuevos ?? {};
  const campos = Array.from(new Set([...Object.keys(anteriores), ...Object.keys(nuevos)]));

  return campos.map((campo) => ({
    campo: nombreCampoLegible(campo),
    antes: formatearValorBitacora(campo, anteriores[campo]),
    despues: formatearValorBitacora(campo, nuevos[campo]),
  }));
});
</script>

<template>
  <ModalBase
    id="modalDetalleBitacora"
    icono="bi-journal-text"
    titulo="Detalle del Registro de Bitácora"
    tamano="grande"
    ocultar-accion-guardar
  >
    <div v-if="registro">
      <div class="row g-3 mb-3">
        <div class="col-md-6">
          <div class="small text-secondary">Fecha y hora</div>
          <div class="fw-semibold text-dark">{{ formatearFechaHora(registro.creado_en) }}</div>
        </div>
        <div class="col-md-6">
          <div class="small text-secondary">Usuario</div>
          <div class="fw-semibold text-dark">{{ registro.usuario }}</div>
        </div>
        <div class="col-md-6">
          <div class="small text-secondary">Proceso</div>
          <div class="fw-semibold text-dark">{{ registro.proceso }}</div>
        </div>
        <div class="col-md-6">
          <div class="small text-secondary">Acción</div>
          <span class="badge rounded-pill" :class="CLASE_ACCION[registro.accion]">
            {{ ETIQUETA_ACCION[registro.accion] }}
          </span>
        </div>
        <div class="col-12">
          <div class="small text-secondary">Registro afectado</div>
          <div class="fw-semibold text-dark">{{ registro.descripcion_resumen || '—' }}</div>
          <div class="small text-secondary">{{ registro.tabla_afectada }} · {{ registro.registro_id }}</div>
        </div>
        <div v-if="registro.motivo" class="col-12">
          <div class="small text-secondary">Motivo</div>
          <div class="text-dark">{{ registro.motivo }}</div>
        </div>
      </div>

      <div v-if="cambios.length === 0" class="text-center text-secondary py-3">
        Este registro no guardó datos adicionales.
      </div>
      <div v-else class="table-responsive mb-3">
        <table class="table table-sm table-hover align-middle mb-0">
          <thead>
            <tr>
              <th>Campo</th>
              <th v-if="mostrarComparativa">Antes</th>
              <th>{{ mostrarComparativa ? 'Después' : 'Valor registrado' }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="cambio in cambios" :key="cambio.campo">
              <td class="fw-semibold text-dark">{{ cambio.campo }}</td>
              <td v-if="mostrarComparativa" class="text-secondary">{{ cambio.antes }}</td>
              <td>{{ cambio.despues }}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="small text-secondary border-top pt-2">
        <div>Dispositivo: {{ registro.dispositivo || '—' }}</div>
        <div>Dirección IP: {{ registro.direccion_ip || '—' }}</div>
        <div>Registro de bitácora N.º {{ registro.id_bitacora }}</div>
      </div>
    </div>
  </ModalBase>
</template>
