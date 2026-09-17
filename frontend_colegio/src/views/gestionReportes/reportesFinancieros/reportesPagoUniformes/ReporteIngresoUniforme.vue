<script setup lang="ts">
import { onMounted, ref } from 'vue';
import api from '@/services/api';
import permisosService from '@/services/permisos.service';
import { abrirModal } from '@/utils/modal';
import {
  descargarBlob,
  extraerNombreArchivo,
  obtenerMensajeErrorDeBlob,
} from '@/utils/descargaBlob';
import ModalReporteIngresoUniforme from '@/views/gestionPagoUniformes/ModalReporteIngresoUniforme.vue';
import type { CicloOpcion, FiltrosReportePagoUniforme } from '@/views/gestionPagoUniformes/tipos';

// Tarjeta autocontenida: no duplica el reporte de ingresos por uniformes, reutiliza
// el mismo modal y el mismo permiso que ya existen en Gestión de Pago de Uniformes,
// solo lo expone también desde el apartado de Reportería > Reportes Financieros.
const MODULO = 'Pago-Uniformes';

const ciclos = ref<CicloOpcion[]>([]);

async function cargarCiclos() {
  try {
    const response = await api.get('/ciclo-escolar');
    ciclos.value = response.data;
  } catch {
    ciclos.value = [];
  }
}

onMounted(() => {
  if (permisosService.puede(MODULO, 'Reporte-Ingresos')) {
    cargarCiclos();
  }
});

const refModalReporteIngresoUniforme = ref<InstanceType<typeof ModalReporteIngresoUniforme> | null>(null);
const generandoReporte = ref(false);
const errorReporte = ref<string | null>(null);

async function generarReporteUniformes(filtros: FiltrosReportePagoUniforme) {
  errorReporte.value = null;
  generandoReporte.value = true;

  try {
    // Se manda la fecha/hora del navegador del usuario (no la del servidor) para
    // que el PDF muestre "Generado el" con la hora local de quien lo pidió.
    const fechaGeneracion = new Date().toLocaleString();

    const response = await api.get('/pagos-uniformes/reportes/ingresos', {
      params: {
        fechaInicio: filtros.fechaInicio,
        fechaFin: filtros.fechaFin,
        idCiclo: filtros.idCiclo,
        fechaGeneracion,
      },
      responseType: 'blob',
    });

    const nombreArchivo =
      extraerNombreArchivo(response.headers['content-disposition']) ??
      `reporte-uniformes-${filtros.fechaInicio}_a_${filtros.fechaFin}.pdf`;

    descargarBlob(new Blob([response.data], { type: 'application/pdf' }), nombreArchivo);
    refModalReporteIngresoUniforme.value?.cerrar();
  } catch (err) {
    errorReporte.value = await obtenerMensajeErrorDeBlob(err, 'No se pudo generar el reporte');
  } finally {
    generandoReporte.value = false;
  }
}
</script>

<template>
  <div v-if="permisosService.puede(MODULO, 'Reporte-Ingresos')" class="card border-0 shadow-sm">
    <div class="card-body d-flex flex-wrap align-items-center justify-content-between gap-3 p-4">
      <div class="d-flex align-items-center gap-3">
        <i class="bi bi-bag icono-reporte shrink-0"></i>
        <div>
          <h2 class="fs-6 fw-bold text-dark mb-1">Ingresos por Venta de Uniformes</h2>
          <p class="text-secondary small mb-0">
            Detalle de los pagos de uniformes cobrados en un rango de fechas de un ciclo escolar.
          </p>
        </div>
      </div>
      <button
        type="button"
        class="btn btn-outline-primary shrink-0"
        @click="abrirModal('modalReporteIngresoUniforme')"
      >
        <i class="bi bi-file-earmark-pdf me-1"></i>Generar Reporte
      </button>
    </div>

    <ModalReporteIngresoUniforme
      ref="refModalReporteIngresoUniforme"
      :ciclos="ciclos"
      :guardando="generandoReporte"
      :error="errorReporte"
      @generar="generarReporteUniformes"
    />
  </div>
</template>

<style scoped>
.icono-reporte {
  font-size: 1.75rem;
  color: var(--bs-primary);
}
</style>
