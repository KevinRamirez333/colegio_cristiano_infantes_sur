<script setup lang="ts">
import { onMounted, ref } from 'vue';
import api from '@/services/api';
import permisosService from '@/services/permisos.service';
import { abrirModal } from '@/utils/modal';
import { descargarBlob, extraerNombreArchivo, obtenerMensajeErrorDeBlob } from '@/utils/descargaBlob';
import ModalReporteAdelanto from '@/views/gestionAdelantos/ModalReporteAdelanto.vue';
import type { CicloOpcion, FiltrosReporteAdelanto } from '@/views/gestionAdelantos/tipos';

// Tarjeta autocontenida: no duplica el reporte de adelantos, reutiliza el mismo
// modal y el mismo permiso que ya existen en Gestión de Adelantos, solo lo expone
// también desde el apartado de Reportería > Reportes Financieros.
const MODULO = 'adelantos';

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
  if (permisosService.puede(MODULO, 'Reporte-Adelantos')) {
    cargarCiclos();
  }
});

const refModalReporteAdelanto = ref<InstanceType<typeof ModalReporteAdelanto> | null>(null);
const generandoReporte = ref(false);
const errorReporte = ref<string | null>(null);

async function generarReporteAdelantos(filtros: FiltrosReporteAdelanto) {
  errorReporte.value = null;
  generandoReporte.value = true;

  try {
    // Se manda la fecha/hora del navegador del usuario (no la del servidor) para
    // que el PDF muestre "Generado el" con la hora local de quien lo pidió.
    const fechaGeneracion = new Date().toLocaleString();

    const response = await api.get('/adelantos/reportes/periodo', {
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
      `reporte-adelantos-${filtros.fechaInicio}_a_${filtros.fechaFin}.pdf`;

    descargarBlob(new Blob([response.data], { type: 'application/pdf' }), nombreArchivo);
    refModalReporteAdelanto.value?.cerrar();
  } catch (err) {
    errorReporte.value = await obtenerMensajeErrorDeBlob(err, 'No se pudo generar el reporte');
  } finally {
    generandoReporte.value = false;
  }
}
</script>

<template>
  <div v-if="permisosService.puede(MODULO, 'Reporte-Adelantos')" class="card border-0 shadow-sm">
    <div class="card-body d-flex flex-wrap align-items-center justify-content-between gap-3 p-4">
      <div class="d-flex align-items-center gap-3">
        <i class="bi bi-cash-coin icono-reporte shrink-0"></i>
        <div>
          <h2 class="fs-6 fw-bold text-dark mb-1">Adelantos Salariales</h2>
          <p class="text-secondary small mb-0">
            Detalle de los adelantos de salario otorgados en un rango de fechas de un ciclo escolar.
          </p>
        </div>
      </div>
      <button
        type="button"
        class="btn btn-outline-primary shrink-0"
        @click="abrirModal('modalReporteAdelanto')"
      >
        <i class="bi bi-file-earmark-pdf me-1"></i>Generar Reporte
      </button>
    </div>

    <ModalReporteAdelanto
      ref="refModalReporteAdelanto"
      :ciclos="ciclos"
      :guardando="generandoReporte"
      :error="errorReporte"
      @generar="generarReporteAdelantos"
    />
  </div>
</template>

<style scoped>
.icono-reporte {
  font-size: 1.75rem;
  color: var(--bs-primary);
}
</style>
