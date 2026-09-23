<script setup lang="ts">
// Página orquestadora: solo pinta el encabezado y la lista de tarjetas de reporte.
// Cada tarjeta vive en su propia carpeta (ver reportesPagoUniformes/) y decide por
// sí misma su permiso, sus datos y el modal que abre. Para agregar un reporte
// financiero nuevo solo hace falta crear su carpeta e importarlo aquí.
import ReporteIngresoUniforme from './reportesPagoUniformes/ReporteIngresoUniforme.vue';
import ReporteIngresoInscripcion from './reportesPagoInscripciones/ReporteIngresoInscripcion.vue';
import ReporteIngresoLibro from './reportesPagoLibros/ReporteIngresoLibro.vue';
import ReporteIngresoActividad from './reportesPagoActividades/ReporteIngresoActividad.vue';
import ReporteIngresoMensualidad from './reportesPagoMensualidad/ReporteIngresoMensualidad.vue';
import SolvenciaMensualidadAlumno from './reportesPagoMensualidad/SolvenciaMensualidadAlumno.vue';
import ReporteEgreso from './reportesEgresos/ReporteEgreso.vue';
import ReporteAdelanto from './reportesAdelantos/ReporteAdelanto.vue';
import ReporteSalario from './reportesSalarios/ReporteSalario.vue';
import ReporteBalanceFinanciero from './balanceFinanciero/ReporteBalanceFinanciero.vue';
</script>

<template>
  <div class="pagina-reportes-financieros min-vh-100 bg-light">
    <div class="container-fluid p-4">
      <div class="mb-4">
        <h1 class="fuente-marca fs-4 text-dark mb-1">Reportes Financieros</h1>
        <p class="text-secondary mb-0">Generación de reportes del área financiera del colegio.</p>
      </div>

      <div class="d-flex flex-column gap-3">
        <ReporteIngresoUniforme />
        <ReporteIngresoInscripcion />
        <ReporteIngresoLibro />
        <ReporteIngresoActividad />
        <ReporteIngresoMensualidad />
        <SolvenciaMensualidadAlumno />
        <ReporteEgreso />
        <ReporteAdelanto />
        <ReporteSalario />
        <ReporteBalanceFinanciero />
      </div>
    </div>
  </div>
</template>

<style scoped>
.pagina-reportes-financieros {
  font-family: 'Source Sans 3', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  color: #1f2937;
}

.fuente-marca {
  font-family: Merriweather, Georgia, serif;
}
</style>
