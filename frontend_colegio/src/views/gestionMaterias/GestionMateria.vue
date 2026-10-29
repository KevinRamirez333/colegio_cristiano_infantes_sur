<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import api from '@/services/api';
import permisosService from '@/services/permisos.service';
import AvisoExito from '@/components/alertas/AvisoExito.vue';
import AvisoError from '@/components/alertas/AvisoError.vue';
import TarjetasEstadisticas from '@/components/tarjetas/TarjetasEstadisticas.vue';
import TablaListado from '@/components/tablas/TablaListado.vue';
import CampoBusquedaTabla from '@/components/tablas/CampoBusquedaTabla.vue';
import ModalAnularConMotivo from '@/components/modales/ModalAnularConMotivo.vue';
import CrearMateria from './CrearMateria.vue';
import EditarMateria from './EditarMateria.vue';
import ModalReporteMaterias from './ModalReporteMaterias.vue';
import type { Materia, DatosEdicionMateria, DatosNuevaMateria, FiltrosReporteMaterias, GradoOpcionReporte } from './tipos';
import { abrirModal } from '@/utils/modal';
import { descargarBlob, extraerNombreArchivo, obtenerMensajeErrorDeBlob } from '@/utils/descargaBlob';

const materias = ref<Materia[]>([]);
const cargando = ref(false);
const error = ref('');

async function cargarMaterias() {
  cargando.value = true;
  error.value = '';

  try {
    const response = await api.get('/materias');
    materias.value = response.data;
  } catch (err) {
    error.value = 'No se pudieron cargar las materias';
  } finally {
    cargando.value = false;
  }
}

const gradosCatalogo = ref<GradoOpcionReporte[]>([]);
async function cargarGrados() {
  try {
    const response = await api.get('/grados/selector');
    gradosCatalogo.value = response.data.map((g: any) => ({ id_grado: g.id_grado, grado: g.nombre, nivel: g.nivel }));
  } catch {
    gradosCatalogo.value = [];
  }
}

onMounted(() => {
  if (permisosService.puede('materias', 'ver')) {
    cargarMaterias();
  }
  if (permisosService.puede('materias', 'reporte-disponibles')) {
    cargarGrados();
  }
});

const busqueda = ref('');
const filtroEstado = ref('');
const materiaSeleccionada = ref<Materia | null>(null);
const refCrearMateria = ref<InstanceType<typeof CrearMateria> | null>(null);
const refEditarMateria = ref<InstanceType<typeof EditarMateria> | null>(null);
const guardandoCreacion = ref(false);
const errorCreacion = ref<string | null>(null);
const guardandoEdicion = ref(false);
const errorEdicion = ref<string | null>(null);
const idCambiandoEstado = ref<number | null>(null);
const materiaParaDesactivar = ref<Materia | null>(null);
const refConfirmarDesactivacion = ref<InstanceType<typeof ModalAnularConMotivo> | null>(null);
const confirmandoDesactivacion = ref(false);
const errorDesactivacion = ref<string | null>(null);

const refAvisoExito = ref<InstanceType<typeof AvisoExito> | null>(null);

const materiasFiltradas = computed(() =>
  materias.value.filter((m) => {
    const coincideTexto = m.nombre.toLowerCase().includes(busqueda.value.toLowerCase());
    const coincideEstado = !filtroEstado.value || m.estado === filtroEstado.value;
    return coincideTexto && coincideEstado;
  }),
);

const totalActivos = computed(() => materias.value.filter((m) => m.estado === 'activo').length);
const totalInactivos = computed(() => materias.value.filter((m) => m.estado === 'inactivo').length);

const tarjetasEstadisticas = computed(() => [
  { etiqueta: 'Materias Activas', valor: totalActivos.value, icono: 'bi-check-circle', clase: 'bg-success-subtle text-success' },
  { etiqueta: 'Materias Inactivas', valor: totalInactivos.value, icono: 'bi-slash-circle', clase: 'bg-danger-subtle text-danger' },
  { etiqueta: 'Total de Materias', valor: materias.value.length, icono: 'bi-journal-bookmark', clase: 'bg-warning-subtle text-warning-emphasis' },
]);

function abrirCreacion() {
  errorCreacion.value = null;
  abrirModal('modalCrearMateria');
}

function abrirEdicion(materia: Materia) {
  errorEdicion.value = null;
  materiaSeleccionada.value = materia;
  abrirModal('modalEditarMateria');
}

async function onGuardarMateria(datos: DatosNuevaMateria) {
  errorCreacion.value = null;
  guardandoCreacion.value = true;

  try {
    await api.post('/materias', {
      nombre: datos.nombre,
    });
    refCrearMateria.value?.cerrar();
    await cargarMaterias();
    refAvisoExito.value?.mostrar('Materia creada correctamente');
  } catch (err: any) {
    errorCreacion.value = err.response?.data?.message ?? 'No se pudo guardar la materia';
  } finally {
    guardandoCreacion.value = false;
  }
}

async function onEditarMateria(datos: DatosEdicionMateria) {
  errorEdicion.value = null;
  guardandoEdicion.value = true;

  try {
    await api.patch(`/materias/${datos.id_materia}`, {
      nombre: datos.nombre,
    });
    refEditarMateria.value?.cerrar();
    await cargarMaterias();
    refAvisoExito.value?.mostrar('Materia actualizada correctamente');
  } catch (err: any) {
    errorEdicion.value = err.response?.data?.message ?? 'No se pudo actualizar la materia';
  } finally {
    guardandoEdicion.value = false;
  }
}

const refModalReporteMaterias = ref<InstanceType<typeof ModalReporteMaterias> | null>(null);
const generandoReporte = ref(false);
const errorReporte = ref<string | null>(null);

async function generarReporteMaterias(filtros: FiltrosReporteMaterias) {
  errorReporte.value = null;
  generandoReporte.value = true;

  try {
    const fechaGeneracion = new Date().toLocaleString();

    const response = await api.get('/materias/reportes/disponibles', {
      params: {
        idGrado: filtros.idGrado ?? undefined,
        fechaGeneracion,
      },
      responseType: 'blob',
    });

    const nombreArchivo =
      extraerNombreArchivo(response.headers['content-disposition']) ?? 'materias-disponibles.pdf';

    descargarBlob(new Blob([response.data], { type: 'application/pdf' }), nombreArchivo);
    refModalReporteMaterias.value?.cerrar();
  } catch (err) {
    errorReporte.value = await obtenerMensajeErrorDeBlob(err, 'No se pudo generar el reporte');
  } finally {
    generandoReporte.value = false;
  }
}

async function activarMateria(materia: Materia) {
  idCambiandoEstado.value = materia.id_materia;
  error.value = '';

  try {
    await api.patch(`/materias/${materia.id_materia}/estado`, { activo: true });
    await cargarMaterias();
  } catch (err: any) {
    error.value = err.response?.data?.message ?? 'No se pudo cambiar el estado de la materia';
  } finally {
    idCambiandoEstado.value = null;
  }
}

// Reactivar una materia no pide confirmación ni motivo (acción de bajo riesgo); desactivarla
// sí, mismo criterio que gestionUsuarios.vue.
function solicitarCambioEstadoMateria(materia: Materia) {
  if (materia.estado === 'activo') {
    errorDesactivacion.value = null;
    materiaParaDesactivar.value = materia;
    abrirModal('modalConfirmarDesactivarMateria');
    return;
  }
  activarMateria(materia);
}

// El backend exige el motivo y lo guarda en la bitácora junto con la materia y la fecha.
async function confirmarDesactivacionMateria(datos: { motivo: string }) {
  if (!materiaParaDesactivar.value) {
    return;
  }
  confirmandoDesactivacion.value = true;
  errorDesactivacion.value = null;
  try {
    await api.patch(`/materias/${materiaParaDesactivar.value.id_materia}/estado`, {
      activo: false,
      motivo: datos.motivo,
    });
    await cargarMaterias();
    refConfirmarDesactivacion.value?.cerrar();
  } catch (err: any) {
    errorDesactivacion.value = err.response?.data?.message ?? 'No se pudo desactivar la materia';
  } finally {
    confirmandoDesactivacion.value = false;
  }
}
</script>

<template>
  <div class="pagina-materias min-vh-100 bg-light">
    <AvisoExito ref="refAvisoExito" />

    <div class="container-fluid p-4">
      <div class="mb-4">
        <h1 class="fuente-marca fs-4 text-dark mb-1">Gestión de Materias</h1>
        <p class="text-secondary mb-0">Crear, modificar y desactivar las materias del catálogo maestro.</p>
      </div>

      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div v-if="permisosService.puede('materias', 'ver')" class="d-flex flex-wrap gap-2">
          <CampoBusquedaTabla v-model="busqueda" placeholder="Buscar por nombre…" />
          <select v-model="filtroEstado" class="form-select" style="max-width: 180px">
            <option value="">Todos los estados</option>
            <option value="activo">Activos</option>
            <option value="inactivo">Inactivos</option>
          </select>
        </div>
        <div class="d-flex gap-2">
          <button
            v-if="permisosService.puede('materias', 'reporte-disponibles')"
            type="button"
            class="btn btn-outline-primary"
            @click="abrirModal('modalReporteMaterias')"
          >
            <i class="bi bi-file-earmark-pdf me-1"></i>Generar Reporte
          </button>
          <button
            v-if="permisosService.puede('materias', 'crear')"
            type="button"
            class="btn btn-primary"
            @click="abrirCreacion"
          >
            <i class="bi bi-plus-lg me-1"></i>Nueva Materia
          </button>
        </div>
      </div>

      <AvisoError :mensaje="error" variante="pagina" />

      <div v-if="!permisosService.puede('materias', 'ver')" class="alert alert-secondary">
        No tienes permiso para ver el listado de materias.
      </div>

      <template v-else>
      <TarjetasEstadisticas :tarjetas="tarjetasEstadisticas" />

      <TablaListado
        :items="materiasFiltradas"
        :cargando="cargando"
        :cantidad-columnas="3"
        nombre-entidad-plural="materias"
        :total-sin-filtrar="materias.length"
        :total-activos="totalActivos"
        :total-inactivos="totalInactivos"
      >
        <template #encabezado>
          <tr>
            <th>Nombre</th>
            <th>Estado</th>
            <th class="text-center">Acciones</th>
          </tr>
        </template>
        <template #fila="{ item: materia }">
          <tr>
            <td class="fw-semibold text-dark text-capitalize">{{ materia.nombre }}</td>
            <td>
              <span
                class="badge rounded-pill"
                :class="materia.estado === 'activo' ? 'bg-success-subtle text-success' : 'bg-danger-subtle text-danger'"
              >
                {{ materia.estado === 'activo' ? 'ACTIVO' : 'INACTIVO' }}
              </span>
            </td>
            <td class="text-center">
              <div class="btn-group" role="group">
                <button
                  v-if="permisosService.puede('materias', 'editar')"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  title="Editar"
                  @click="abrirEdicion(materia)"
                >
                  <i class="bi bi-pencil"></i>
                </button>
                <button
                  v-if="permisosService.puede('materias', materia.estado === 'activo' ? 'desactivar' : 'activar')"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  :title="materia.estado === 'activo' ? 'Desactivar' : 'Activar'"
                  :disabled="idCambiandoEstado === materia.id_materia"
                  @click="solicitarCambioEstadoMateria(materia)"
                >
                  <i class="bi" :class="materia.estado === 'activo' ? 'bi-slash-circle' : 'bi-check-circle'"></i>
                </button>
              </div>
            </td>
          </tr>
        </template>
      </TablaListado>
      </template>
    </div>

    <CrearMateria
      ref="refCrearMateria"
      :guardando="guardandoCreacion"
      :error="errorCreacion"
      @guardar="onGuardarMateria"
    />

    <EditarMateria
      ref="refEditarMateria"
      :materia="materiaSeleccionada"
      :guardando="guardandoEdicion"
      :error="errorEdicion"
      @guardar="onEditarMateria"
    />

    <ModalAnularConMotivo
      id="modalConfirmarDesactivarMateria"
      ref="refConfirmarDesactivacion"
      icono="bi-slash-circle"
      titulo="Desactivar Materia"
      texto-anular="Desactivar"
      texto-procesando="Desactivando…"
      etiqueta-motivo="Motivo de la desactivación"
      placeholder-motivo="Ej. la materia ya no se imparte"
      ayuda-motivo="Queda registro de este motivo y de quién desactivó la materia."
      :guardando="confirmandoDesactivacion"
      :error="errorDesactivacion"
      @confirmar="confirmarDesactivacionMateria"
    >
      <p v-if="materiaParaDesactivar" class="mb-0">
        ¿Deseas desactivar la materia <strong>{{ materiaParaDesactivar.nombre }}</strong
        >? Podrás reactivarla más adelante.
      </p>
    </ModalAnularConMotivo>

    <ModalReporteMaterias
      ref="refModalReporteMaterias"
      :grados-catalogo="gradosCatalogo"
      :guardando="generandoReporte"
      :error="errorReporte"
      @generar="generarReporteMaterias"
    />
  </div>
</template>

<style scoped>
/* La paleta institucional (--bs-primary/--bs-dark/etc.) ya no se redeclara
   aquí: vive una sola vez en src/assets/tema.css (:root) y se hereda. */
.pagina-materias {
  font-family: 'Source Sans 3', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  color: #1f2937;
}

.fuente-marca {
  font-family: Merriweather, Georgia, serif;
}

.pagina-materias .btn-primary {
  --bs-btn-bg: var(--bs-primary);
  --bs-btn-border-color: var(--bs-primary);
  --bs-btn-hover-bg: var(--bs-dark);
  --bs-btn-hover-border-color: var(--bs-dark);
}

.pagina-materias .btn-outline-secondary {
  --bs-btn-color: var(--bs-dark);
  --bs-btn-hover-bg: var(--bs-dark);
  --bs-btn-hover-border-color: var(--bs-dark);
}

.pagina-materias .form-control:focus,
.pagina-materias .form-select:focus {
  border-color: var(--bs-primary);
  box-shadow: 0 0 0 0.25rem rgba(var(--bs-primary-rgb), 0.15);
}

.pagina-materias thead th {
  background: var(--bs-dark);
  color: #fff;
  font-size: 0.74rem;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  border: none;
}
</style>
