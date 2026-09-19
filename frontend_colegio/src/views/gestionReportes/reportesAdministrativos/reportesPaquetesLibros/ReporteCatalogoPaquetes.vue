<script setup lang="ts">
import { ref } from 'vue';
import api from '@/services/api';
import permisosService from '@/services/permisos.service';
import AvisoError from '@/components/alertas/AvisoError.vue';
import { descargarBlob, extraerNombreArchivo, obtenerMensajeErrorDeBlob } from '@/utils/descargaBlob';

// Tarjeta autocontenida: listado completo sin filtros (ni fechas ni de otro tipo), por
// eso no hay modal, el botón dispara la descarga directo. Mismo permiso que el botón
// de reporte de Gestión de Paquetes.
const MODULO = 'paquetes';

const generandoReporte = ref(false);
const errorReporte = ref<string | null>(null);

async function generarReporteCatalogo() {
  errorReporte.value = null;
  generandoReporte.value = true;

  try {
    const fechaGeneracion = new Date().toLocaleString();

    const response = await api.get('/paquetes/reportes/catalogo', {
      params: { fechaGeneracion },
      responseType: 'blob',
    });

    const nombreArchivo =
      extraerNombreArchivo(response.headers['content-disposition']) ?? 'reporte-catalogo-paquetes.pdf';

    descargarBlob(new Blob([response.data], { type: 'application/pdf' }), nombreArchivo);
  } catch (err) {
    errorReporte.value = await obtenerMensajeErrorDeBlob(err, 'No se pudo generar el reporte');
  } finally {
    generandoReporte.value = false;
  }
}
</script>

<template>
  <div v-if="permisosService.puede(MODULO, 'reporte-catalogo')" class="card border-0 shadow-sm">
    <div class="card-body d-flex flex-wrap align-items-center justify-content-between gap-3 p-4">
      <div class="d-flex align-items-center gap-3">
        <i class="bi bi-box-seam icono-reporte shrink-0"></i>
        <div>
          <h2 class="fs-6 fw-bold text-dark mb-1">Catálogo de Paquetes de Libros</h2>
          <p class="text-secondary small mb-0">
            Listado completo de paquetes con el contenido de libros incluidos en cada uno.
          </p>
        </div>
      </div>
      <button
        type="button"
        class="btn btn-outline-primary shrink-0"
        :disabled="generandoReporte"
        @click="generarReporteCatalogo"
      >
        <span v-if="generandoReporte" class="spinner-border spinner-border-sm me-1" role="status" aria-hidden="true"></span>
        <i v-else class="bi bi-file-earmark-pdf me-1"></i>
        {{ generandoReporte ? 'Generando…' : 'Generar Reporte' }}
      </button>
    </div>
    <div v-if="errorReporte" class="px-4 pb-3">
      <AvisoError :mensaje="errorReporte" variante="modal" />
    </div>
  </div>
</template>

<style scoped>
.icono-reporte {
  font-size: 1.75rem;
  color: var(--bs-primary);
}
</style>
