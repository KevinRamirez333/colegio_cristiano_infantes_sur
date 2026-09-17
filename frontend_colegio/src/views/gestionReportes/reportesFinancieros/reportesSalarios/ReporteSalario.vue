<script setup lang="ts">
import { onMounted, ref } from 'vue';
import api from '@/services/api';
import permisosService from '@/services/permisos.service';
import { abrirModal } from '@/utils/modal';
import { descargarBlob, extraerNombreArchivo, obtenerMensajeErrorDeBlob } from '@/utils/descargaBlob';
import ModalReporteSalario from '@/views/gestionSalarios/ModalReporteSalario.vue';
import type { CicloOpcionReporte, FiltrosReporteSalarios, Planilla } from '@/views/gestionSalarios/tipos';

// Tarjeta autocontenida: no duplica el reporte de salarios, reutiliza el mismo
// modal y el mismo permiso que ya existen en Gestión de Salarios, solo lo expone
// también desde el apartado de Reportería > Reportes Financieros.
const MODULO = 'salarios';

const ciclos = ref<CicloOpcionReporte[]>([]);

async function cargarCiclos() {
  try {
    const response = await api.get('/ciclo-escolar');
    ciclos.value = response.data;
  } catch {
    ciclos.value = [];
  }
}

// El modal necesita el listado de planillas para saber qué meses ya están
// generados por ciclo (el selector de meses solo habilita esos).
const planillas = ref<Planilla[]>([]);

async function cargarPlanillas() {
  try {
    const response = await api.get('/planillas');
    planillas.value = response.data;
  } catch {
    planillas.value = [];
  }
}

onMounted(() => {
  if (permisosService.puede(MODULO, 'Reporte-Salarios')) {
    cargarCiclos();
    cargarPlanillas();
  }
});

const refModalReporteSalario = ref<InstanceType<typeof ModalReporteSalario> | null>(null);
const generandoReporte = ref(false);
const errorReporte = ref<string | null>(null);

async function generarReporteSalarios(filtros: FiltrosReporteSalarios) {
  errorReporte.value = null;
  generandoReporte.value = true;

  try {
    // Se manda la fecha/hora del navegador del usuario (no la del servidor) para
    // que el PDF muestre "Generado el" con la hora local de quien lo pidió.
    const fechaGeneracion = new Date().toLocaleString();

    const response = await api.get('/planillas/reportes/periodo', {
      params: {
        meses: filtros.meses.join(','),
        idCiclo: filtros.idCiclo,
        fechaGeneracion,
      },
      responseType: 'blob',
    });

    const nombreArchivo =
      extraerNombreArchivo(response.headers['content-disposition']) ??
      `reporte-salarios-${filtros.idCiclo}-meses-${filtros.meses.join('-')}.pdf`;

    descargarBlob(new Blob([response.data], { type: 'application/pdf' }), nombreArchivo);
    refModalReporteSalario.value?.cerrar();
  } catch (err) {
    errorReporte.value = await obtenerMensajeErrorDeBlob(err, 'No se pudo generar el reporte');
  } finally {
    generandoReporte.value = false;
  }
}
</script>

<template>
  <div v-if="permisosService.puede(MODULO, 'Reporte-Salarios')" class="card border-0 shadow-sm">
    <div class="card-body d-flex flex-wrap align-items-center justify-content-between gap-3 p-4">
      <div class="d-flex align-items-center gap-3">
        <i class="bi bi-cash-coin icono-reporte shrink-0"></i>
        <div>
          <h2 class="fs-6 fw-bold text-dark mb-1">Salarios por Periodo</h2>
          <p class="text-secondary small mb-0">
            Detalle de las planillas mensuales generadas en un ciclo escolar, elegidas mes a mes.
          </p>
        </div>
      </div>
      <button
        type="button"
        class="btn btn-outline-primary shrink-0"
        @click="abrirModal('modalReporteSalario')"
      >
        <i class="bi bi-file-earmark-pdf me-1"></i>Generar Reporte
      </button>
    </div>

    <ModalReporteSalario
      ref="refModalReporteSalario"
      :ciclos="ciclos"
      :planillas="planillas"
      :guardando="generandoReporte"
      :error="errorReporte"
      @generar="generarReporteSalarios"
    />
  </div>
</template>

<style scoped>
.icono-reporte {
  font-size: 1.75rem;
  color: var(--bs-primary);
}
</style>
