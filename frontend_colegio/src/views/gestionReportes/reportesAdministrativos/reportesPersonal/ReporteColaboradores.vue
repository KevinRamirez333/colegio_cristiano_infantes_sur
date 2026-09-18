<script setup lang="ts">
import { onMounted, ref } from 'vue';
import api from '@/services/api';
import permisosService from '@/services/permisos.service';
import { abrirModal } from '@/utils/modal';
import { descargarBlob, extraerNombreArchivo, obtenerMensajeErrorDeBlob, sanearParteNombreArchivo } from '@/utils/descargaBlob';
import ModalReporteColaboradores from '@/views/gestionEmpleados/ModalReporteColaboradores.vue';
import type { CargoDisponible, FiltrosReporteColaboradores, TipoEmpleadoDisponible } from '@/views/gestionEmpleados/tipos';

// Tarjeta autocontenida: no duplica el reporte de colaboradores, reutiliza el mismo
// modal y el mismo permiso que ya existen en Gestión de Empleados, solo lo expone
// también desde el apartado de Reportería > Reportes Administrativos.
const MODULO = 'empleados';

const cargosCatalogo = ref<CargoDisponible[]>([]);
async function cargarCargos() {
  try {
    const response = await api.get('/cargos');
    cargosCatalogo.value = (response.data as CargoDisponible[]).filter((c) => c.estado === 'activo');
  } catch {
    cargosCatalogo.value = [];
  }
}

const tiposCatalogo = ref<TipoEmpleadoDisponible[]>([]);
async function cargarTipos() {
  try {
    const response = await api.get('/tipos-empleado');
    tiposCatalogo.value = (response.data as TipoEmpleadoDisponible[]).filter((t) => t.estado === 'activo');
  } catch {
    tiposCatalogo.value = [];
  }
}

onMounted(() => {
  if (permisosService.puede(MODULO, 'reporte-colaboradores')) {
    cargarCargos();
    cargarTipos();
  }
});

const refModalReporteColaboradores = ref<InstanceType<typeof ModalReporteColaboradores> | null>(null);
const generandoReporte = ref(false);
const errorReporte = ref<string | null>(null);

// El backend arma un nombre descriptivo, pero el navegador no puede leer el header
// Content-Disposition en este proyecto (CORS no lo expone), así que este es el nombre
// de respaldo real que se termina usando.
function nombreArchivoDefectoColaboradores(filtros: FiltrosReporteColaboradores): string {
  if (filtros.criterio === 'cargo') {
    if (filtros.idCargo === null) return 'colaboradores-por-cargo-todos.pdf';
    const cargo = cargosCatalogo.value.find((c) => c.id_cargo === filtros.idCargo);
    return `colaboradores-cargo-${sanearParteNombreArchivo((cargo?.nombre ?? 'cargo').toLowerCase())}.pdf`;
  }
  if (filtros.idTipo === null) return 'colaboradores-por-tipo-todos.pdf';
  const tipo = tiposCatalogo.value.find((t) => t.id_tipo === filtros.idTipo);
  return `colaboradores-tipo-${sanearParteNombreArchivo((tipo?.nombre ?? 'tipo').toLowerCase())}.pdf`;
}

async function generarReporteColaboradores(filtros: FiltrosReporteColaboradores) {
  errorReporte.value = null;
  generandoReporte.value = true;

  try {
    const fechaGeneracion = new Date().toLocaleString();

    const response = await api.get('/empleados/reportes/colaboradores', {
      params: {
        criterio: filtros.criterio,
        idCargo: filtros.idCargo ?? undefined,
        idTipo: filtros.idTipo ?? undefined,
        fechaGeneracion,
      },
      responseType: 'blob',
    });

    const nombreArchivo =
      extraerNombreArchivo(response.headers['content-disposition']) ?? nombreArchivoDefectoColaboradores(filtros);

    descargarBlob(new Blob([response.data], { type: 'application/pdf' }), nombreArchivo);
    refModalReporteColaboradores.value?.cerrar();
  } catch (err) {
    errorReporte.value = await obtenerMensajeErrorDeBlob(err, 'No se pudo generar el reporte');
  } finally {
    generandoReporte.value = false;
  }
}
</script>

<template>
  <div v-if="permisosService.puede(MODULO, 'reporte-colaboradores')" class="card border-0 shadow-sm">
    <div class="card-body d-flex flex-wrap align-items-center justify-content-between gap-3 p-4">
      <div class="d-flex align-items-center gap-3">
        <i class="bi bi-person-badge icono-reporte shrink-0"></i>
        <div>
          <h2 class="fs-6 fw-bold text-dark mb-1">Colaboradores</h2>
          <p class="text-secondary small mb-0">Listado de personal filtrado por cargo o por tipo de empleado.</p>
        </div>
      </div>
      <button
        type="button"
        class="btn btn-outline-primary shrink-0"
        @click="abrirModal('modalReporteColaboradores')"
      >
        <i class="bi bi-file-earmark-pdf me-1"></i>Generar Reporte
      </button>
    </div>

    <ModalReporteColaboradores
      ref="refModalReporteColaboradores"
      :cargos-catalogo="cargosCatalogo"
      :tipos-catalogo="tiposCatalogo"
      :guardando="generandoReporte"
      :error="errorReporte"
      @generar="generarReporteColaboradores"
    />
  </div>
</template>

<style scoped>
.icono-reporte {
  font-size: 1.75rem;
  color: var(--bs-primary);
}
</style>
