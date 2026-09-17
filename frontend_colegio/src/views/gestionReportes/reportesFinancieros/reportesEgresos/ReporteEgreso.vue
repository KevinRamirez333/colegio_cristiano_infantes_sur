<script setup lang="ts">
import { onMounted, ref } from 'vue';
import api from '@/services/api';
import permisosService from '@/services/permisos.service';
import { abrirModal } from '@/utils/modal';
import { descargarBlob, extraerNombreArchivo, obtenerMensajeErrorDeBlob } from '@/utils/descargaBlob';
import ModalReporteEgreso from '@/views/gestionEgresos/ModalReporteEgreso.vue';
import type { CicloOpcion, FiltrosReporteEgreso } from '@/views/gestionEgresos/tipos';

// Tarjeta autocontenida: no duplica el reporte de egresos, reutiliza el mismo
// modal y el mismo permiso que ya existen en Control de Egresos, solo lo expone
// también desde el apartado de Reportería > Reportes Financieros.
const MODULO = 'Egresos';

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
  if (permisosService.puede(MODULO, 'Reporte-Egresos')) {
    cargarCiclos();
  }
});

const refModalReporteEgreso = ref<InstanceType<typeof ModalReporteEgreso> | null>(null);
const generandoReporte = ref(false);
const errorReporte = ref<string | null>(null);

async function generarReporteEgresos(filtros: FiltrosReporteEgreso) {
  errorReporte.value = null;
  generandoReporte.value = true;

  try {
    // Se manda la fecha/hora del navegador del usuario (no la del servidor) para
    // que el PDF muestre "Generado el" con la hora local de quien lo pidió.
    const fechaGeneracion = new Date().toLocaleString();

    const response = await api.get('/egresos/reportes/periodo', {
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
      `reporte-egresos-${filtros.fechaInicio}_a_${filtros.fechaFin}.pdf`;

    descargarBlob(new Blob([response.data], { type: 'application/pdf' }), nombreArchivo);
    refModalReporteEgreso.value?.cerrar();
  } catch (err) {
    errorReporte.value = await obtenerMensajeErrorDeBlob(err, 'No se pudo generar el reporte');
  } finally {
    generandoReporte.value = false;
  }
}
</script>

<template>
  <div v-if="permisosService.puede(MODULO, 'Reporte-Egresos')" class="card border-0 shadow-sm">
    <div class="card-body d-flex flex-wrap align-items-center justify-content-between gap-3 p-4">
      <div class="d-flex align-items-center gap-3">
        <i class="bi bi-cash-stack icono-reporte shrink-0"></i>
        <div>
          <h2 class="fs-6 fw-bold text-dark mb-1">Egresos</h2>
          <p class="text-secondary small mb-0">
            Detalle de los egresos registrados en un rango de fechas de un ciclo escolar.
          </p>
        </div>
      </div>
      <button
        type="button"
        class="btn btn-outline-primary shrink-0"
        @click="abrirModal('modalReporteEgreso')"
      >
        <i class="bi bi-file-earmark-pdf me-1"></i>Generar Reporte
      </button>
    </div>

    <ModalReporteEgreso
      ref="refModalReporteEgreso"
      :ciclos="ciclos"
      :guardando="generandoReporte"
      :error="errorReporte"
      @generar="generarReporteEgresos"
    />
  </div>
</template>

<style scoped>
.icono-reporte {
  font-size: 1.75rem;
  color: var(--bs-primary);
}
</style>
