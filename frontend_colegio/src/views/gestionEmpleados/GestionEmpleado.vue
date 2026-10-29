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
import CrearEmpleado from './CrearEmpleado.vue';
import EditarEmpleado from './EditarEmpleado.vue';
import DetalleEmpleado from './DetalleEmpleado.vue';
import ModalReporteColaboradores from './ModalReporteColaboradores.vue';
import type {
  CargoDisponible,
  DatosEdicionEmpleado,
  DatosNuevoEmpleado,
  Empleado,
  FiltrosReporteColaboradores,
  TipoEmpleadoDisponible,
} from './tipos';
import { abrirModal } from '@/utils/modal';
import { descargarBlob, extraerNombreArchivo, obtenerMensajeErrorDeBlob, sanearParteNombreArchivo } from '@/utils/descargaBlob';

const empleados = ref<Empleado[]>([]);
const cargando = ref(false);
const error = ref('');
const tiposDisponibles = ref<TipoEmpleadoDisponible[]>([]);

async function cargarEmpleados() {
  cargando.value = true;
  error.value = '';

  try {
    const response = await api.get('/empleados');
    empleados.value = response.data;
  } catch (err) {
    error.value = 'No se pudieron cargar los empleados';
  } finally {
    cargando.value = false;
  }
}

async function cargarTiposDisponibles() {
  try {
    const response = await api.get('/tipos-empleado');
    tiposDisponibles.value = (response.data as TipoEmpleadoDisponible[]).filter((t) => t.estado === 'activo');
  } catch (err) {
    // El selector de tipo simplemente queda vacío; no bloquea el resto de la pantalla.
  }
}

const cargosDisponibles = ref<CargoDisponible[]>([]);
async function cargarCargosDisponibles() {
  try {
    const response = await api.get('/cargos');
    cargosDisponibles.value = (response.data as CargoDisponible[]).filter((c) => c.estado === 'activo');
  } catch (err) {
    // El selector de cargo del reporte simplemente queda vacío; no bloquea el resto de la pantalla.
  }
}

onMounted(() => {
  if (permisosService.puede('empleados', 'ver')) {
    cargarEmpleados();
  }
  cargarTiposDisponibles();
  if (permisosService.puede('empleados', 'reporte-colaboradores')) {
    cargarCargosDisponibles();
  }
});

const busqueda = ref('');
const filtroEstado = ref('');
const empleadoSeleccionado = ref<Empleado | null>(null);
const refCrearEmpleado = ref<InstanceType<typeof CrearEmpleado> | null>(null);
const refEditarEmpleado = ref<InstanceType<typeof EditarEmpleado> | null>(null);
const guardandoCreacion = ref(false);
const errorCreacion = ref<string | null>(null);
const guardandoEdicion = ref(false);
const errorEdicion = ref<string | null>(null);
const idCambiandoEstado = ref<number | null>(null);
const empleadoParaDesactivar = ref<Empleado | null>(null);
const refConfirmarDesactivacion = ref<InstanceType<typeof ModalAnularConMotivo> | null>(null);
const confirmandoDesactivacion = ref(false);
const errorDesactivacion = ref<string | null>(null);

const refAvisoExito = ref<InstanceType<typeof AvisoExito> | null>(null);

const empleadosFiltrados = computed(() =>
  empleados.value.filter((e) => {
    const texto = `${e.nombre} ${e.apellido} ${e.dpi ?? ''} ${e.tipo} ${e.cargo}`.toLowerCase();
    const coincideTexto = texto.includes(busqueda.value.toLowerCase());
    const coincideEstado = !filtroEstado.value || e.estado === filtroEstado.value;
    return coincideTexto && coincideEstado;
  }),
);

const totalActivos = computed(() => empleados.value.filter((e) => e.estado === 'activo').length);
const totalInactivos = computed(() => empleados.value.filter((e) => e.estado === 'inactivo').length);

const tarjetasEstadisticas = computed(() => [
  { etiqueta: 'Empleados Activos', valor: totalActivos.value, icono: 'bi-check-circle', clase: 'bg-success-subtle text-success' },
  { etiqueta: 'Empleados Inactivos', valor: totalInactivos.value, icono: 'bi-slash-circle', clase: 'bg-danger-subtle text-danger' },
  { etiqueta: 'Total de Empleados', valor: empleados.value.length, icono: 'bi-person-badge', clase: 'bg-warning-subtle text-warning-emphasis' },
]);

function abrirCreacion() {
  errorCreacion.value = null;
  abrirModal('modalCrearEmpleado');
}

function abrirEdicion(empleado: Empleado) {
  errorEdicion.value = null;
  empleadoSeleccionado.value = empleado;
  abrirModal('modalEditarEmpleado');
}

function abrirDetalle(empleado: Empleado) {
  empleadoSeleccionado.value = empleado;
  abrirModal('modalDetalleEmpleado');
}

async function onGuardarEmpleado(datos: DatosNuevoEmpleado) {
  errorCreacion.value = null;
  guardandoCreacion.value = true;

  try {
    await api.post('/empleados', {
      id_tipo: datos.id_tipo,
      id_cargo: datos.id_cargo,
      nombre: datos.nombre,
      apellido: datos.apellido,
      dpi: datos.dpi || null,
      nit: datos.nit || null,
      direccion: datos.direccion,
      telefono: datos.telefono,
      fecha_ingreso: datos.fecha_ingreso || null,
      salario_base: datos.salario_base,
    });
    refCrearEmpleado.value?.cerrar();
    await cargarEmpleados();
    refAvisoExito.value?.mostrar('Empleado creado correctamente');
  } catch (err: any) {
    errorCreacion.value = err.response?.data?.message ?? 'No se pudo guardar el empleado';
  } finally {
    guardandoCreacion.value = false;
  }
}

async function onEditarEmpleado(datos: DatosEdicionEmpleado) {
  errorEdicion.value = null;
  const salarioCambio = Number(datos.salario_base) !== Number(empleadoSeleccionado.value?.salario_base);
  if (salarioCambio && !datos.motivo_bitacora) {
    errorEdicion.value = 'Indica el motivo del cambio de salario';
    return;
  }
  guardandoEdicion.value = true;

  try {
    await api.patch(`/empleados/${datos.id_empleado}`, {
      id_tipo: datos.id_tipo,
      id_cargo: datos.id_cargo,
      nombre: datos.nombre,
      apellido: datos.apellido,
      dpi: datos.dpi || null,
      nit: datos.nit || null,
      direccion: datos.direccion,
      telefono: datos.telefono,
      fecha_ingreso: datos.fecha_ingreso || null,
      salario_base: datos.salario_base,
      motivo_bitacora: datos.motivo_bitacora || undefined,
    });
    refEditarEmpleado.value?.cerrar();
    await cargarEmpleados();
    refAvisoExito.value?.mostrar('Empleado actualizado correctamente');
  } catch (err: any) {
    errorEdicion.value = err.response?.data?.message ?? 'No se pudo actualizar el empleado';
  } finally {
    guardandoEdicion.value = false;
  }
}

const refModalReporteColaboradores = ref<InstanceType<typeof ModalReporteColaboradores> | null>(null);
const generandoReporte = ref(false);
const errorReporte = ref<string | null>(null);

// El backend arma un nombre descriptivo, pero el navegador no puede leer el header
// Content-Disposition en este proyecto (CORS no lo expone, ver ModalReporteHorario /
// GestionHorario.vue), así que este es el nombre de respaldo real que se termina
// usando, calculado con los mismos catálogos que ya carga esta pantalla.
function nombreArchivoDefectoColaboradores(filtros: FiltrosReporteColaboradores): string {
  if (filtros.criterio === 'cargo') {
    if (filtros.idCargo === null) return 'colaboradores-por-cargo-todos.pdf';
    const cargo = cargosDisponibles.value.find((c) => c.id_cargo === filtros.idCargo);
    return `colaboradores-cargo-${sanearParteNombreArchivo((cargo?.nombre ?? 'cargo').toLowerCase())}.pdf`;
  }
  if (filtros.idTipo === null) return 'colaboradores-por-tipo-todos.pdf';
  const tipo = tiposDisponibles.value.find((t) => t.id_tipo === filtros.idTipo);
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

async function activarEmpleado(empleado: Empleado) {
  idCambiandoEstado.value = empleado.id_empleado;
  error.value = '';

  try {
    await api.patch(`/empleados/${empleado.id_empleado}/estado`, { activo: true });
    await cargarEmpleados();
  } catch (err: any) {
    error.value = err.response?.data?.message ?? 'No se pudo cambiar el estado del empleado';
  } finally {
    idCambiandoEstado.value = null;
  }
}

// Reactivar un empleado no pide confirmación ni motivo (acción de bajo riesgo); desactivarlo
// sí, mismo criterio que gestionUsuarios.vue.
function solicitarCambioEstadoEmpleado(empleado: Empleado) {
  if (empleado.estado === 'activo') {
    errorDesactivacion.value = null;
    empleadoParaDesactivar.value = empleado;
    abrirModal('modalConfirmarDesactivarEmpleado');
    return;
  }
  activarEmpleado(empleado);
}

// El backend exige el motivo y lo guarda en la bitácora junto con el empleado y la fecha.
async function confirmarDesactivacionEmpleado(datos: { motivo: string }) {
  if (!empleadoParaDesactivar.value) {
    return;
  }
  confirmandoDesactivacion.value = true;
  errorDesactivacion.value = null;
  try {
    await api.patch(`/empleados/${empleadoParaDesactivar.value.id_empleado}/estado`, {
      activo: false,
      motivo: datos.motivo,
    });
    await cargarEmpleados();
    refConfirmarDesactivacion.value?.cerrar();
  } catch (err: any) {
    errorDesactivacion.value = err.response?.data?.message ?? 'No se pudo desactivar al empleado';
  } finally {
    confirmandoDesactivacion.value = false;
  }
}

</script>

<template>
  <div class="pagina-empleados min-vh-100 bg-light">
    <AvisoExito ref="refAvisoExito" />

    <div class="container-fluid p-4">
      <div class="mb-4">
        <h1 class="fuente-marca fs-4 text-dark mb-1">Gestión de Empleados</h1>
        <p class="text-secondary mb-0">Crear, modificar y desactivar los empleados del colegio.</p>
      </div>

      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div v-if="permisosService.puede('empleados', 'ver')" class="d-flex flex-wrap gap-2">
          <CampoBusquedaTabla v-model="busqueda" placeholder="Buscar por nombre, DPI, tipo o cargo…" />
          <select v-model="filtroEstado" class="form-select" style="max-width: 180px">
            <option value="">Todos los estados</option>
            <option value="activo">Activos</option>
            <option value="inactivo">Inactivos</option>
          </select>
        </div>
        <div class="d-flex gap-2">
          <button
            v-if="permisosService.puede('empleados', 'reporte-colaboradores')"
            type="button"
            class="btn btn-outline-primary"
            @click="abrirModal('modalReporteColaboradores')"
          >
            <i class="bi bi-file-earmark-pdf me-1"></i>Generar Reporte
          </button>
          <button
            v-if="permisosService.puede('empleados', 'crear')"
            type="button"
            class="btn btn-primary"
            @click="abrirCreacion"
          >
            <i class="bi bi-plus-lg me-1"></i>Nuevo Empleado
          </button>
        </div>
      </div>

      <AvisoError :mensaje="error" variante="pagina" />

      <div v-if="!permisosService.puede('empleados', 'ver')" class="alert alert-secondary">
        No tienes permiso para ver el listado de empleados.
      </div>

      <template v-else>
      <TarjetasEstadisticas :tarjetas="tarjetasEstadisticas" />

      <TablaListado
        :items="empleadosFiltrados"
        :cargando="cargando"
        :cantidad-columnas="8"
        nombre-entidad-plural="empleados"
        :total-sin-filtrar="empleados.length"
        :total-activos="totalActivos"
        :total-inactivos="totalInactivos"
      >
        <template #encabezado>
          <tr>
            <th>Nombre completo</th>
            <th>DPI</th>
            <th>Teléfono</th>
            <th>Tipo</th>
            <th>Cargo</th>
            <th>Salario Base</th>
            <th>Estado</th>
            <th class="text-center">Acciones</th>
          </tr>
        </template>
        <template #fila="{ item: empleado }">
          <tr>
            <td class="fw-semibold text-dark">{{ empleado.nombre }} {{ empleado.apellido }}</td>
            <td>{{ empleado.dpi || '—' }}</td>
            <td>{{ empleado.telefono }}</td>
            <td>
              <span class="badge rounded-pill bg-primary-subtle text-primary-emphasis border border-primary-subtle">
                {{ empleado.tipo }}
              </span>
            </td>
            <td>{{ empleado.cargo }}</td>
            <td>Q{{ Number(empleado.salario_base).toFixed(2) }}</td>
            <td>
              <span
                class="badge rounded-pill"
                :class="empleado.estado === 'activo' ? 'bg-success-subtle text-success' : 'bg-danger-subtle text-danger'"
              >
                {{ empleado.estado === 'activo' ? 'ACTIVO' : 'INACTIVO' }}
              </span>
            </td>
            <td class="text-center">
              <div class="btn-group" role="group">
                <button
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  title="Ver detalle"
                  @click="abrirDetalle(empleado)"
                >
                  <i class="bi bi-eye"></i>
                </button>
                <button
                  v-if="permisosService.puede('empleados', 'editar')"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  title="Editar"
                  @click="abrirEdicion(empleado)"
                >
                  <i class="bi bi-pencil"></i>
                </button>
                <button
                  v-if="permisosService.puede('empleados', empleado.estado === 'activo' ? 'desactivar' : 'activar')"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  :title="empleado.estado === 'activo' ? 'Desactivar' : 'Activar'"
                  :disabled="idCambiandoEstado === empleado.id_empleado"
                  @click="solicitarCambioEstadoEmpleado(empleado)"
                >
                  <i class="bi" :class="empleado.estado === 'activo' ? 'bi-slash-circle' : 'bi-check-circle'"></i>
                </button>
              </div>
            </td>
          </tr>
        </template>
      </TablaListado>
      </template>
    </div>

    <CrearEmpleado
      ref="refCrearEmpleado"
      :tipos="tiposDisponibles"
      :guardando="guardandoCreacion"
      :error="errorCreacion"
      @guardar="onGuardarEmpleado"
    />

    <EditarEmpleado
      ref="refEditarEmpleado"
      :empleado="empleadoSeleccionado"
      :tipos="tiposDisponibles"
      :guardando="guardandoEdicion"
      :error="errorEdicion"
      @guardar="onEditarEmpleado"
    />

    <DetalleEmpleado :empleado="empleadoSeleccionado" />

    <ModalAnularConMotivo
      id="modalConfirmarDesactivarEmpleado"
      ref="refConfirmarDesactivacion"
      icono="bi-slash-circle"
      titulo="Desactivar Empleado"
      texto-anular="Desactivar"
      texto-procesando="Desactivando…"
      etiqueta-motivo="Motivo de la desactivación"
      placeholder-motivo="Ej. renuncia del empleado"
      ayuda-motivo="Queda registro de este motivo y de quién desactivó al empleado."
      :guardando="confirmandoDesactivacion"
      :error="errorDesactivacion"
      @confirmar="confirmarDesactivacionEmpleado"
    >
      <p v-if="empleadoParaDesactivar" class="mb-0">
        ¿Deseas desactivar al empleado
        <strong>{{ empleadoParaDesactivar.nombre }} {{ empleadoParaDesactivar.apellido }}</strong
        >? Dejará de incluirse en las nuevas planillas y, si es catedrático, se desmarcará. Podrás reactivarlo más
        adelante.
      </p>
    </ModalAnularConMotivo>

    <ModalReporteColaboradores
      ref="refModalReporteColaboradores"
      :cargos-catalogo="cargosDisponibles"
      :tipos-catalogo="tiposDisponibles"
      :guardando="generandoReporte"
      :error="errorReporte"
      @generar="generarReporteColaboradores"
    />
  </div>
</template>

<style scoped>
/* La paleta institucional (--bs-primary/--bs-dark/etc.) ya no se redeclara
   aquí: vive una sola vez en src/assets/tema.css (:root) y se hereda. */
.pagina-empleados {
  font-family: 'Source Sans 3', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  color: #1f2937;
}

.fuente-marca {
  font-family: Merriweather, Georgia, serif;
}

.pagina-empleados .btn-primary {
  --bs-btn-bg: var(--bs-primary);
  --bs-btn-border-color: var(--bs-primary);
  --bs-btn-hover-bg: var(--bs-dark);
  --bs-btn-hover-border-color: var(--bs-dark);
}

.pagina-empleados .btn-outline-secondary {
  --bs-btn-color: var(--bs-dark);
  --bs-btn-hover-bg: var(--bs-dark);
  --bs-btn-hover-border-color: var(--bs-dark);
}

.pagina-empleados .form-control:focus,
.pagina-empleados .form-select:focus {
  border-color: var(--bs-primary);
  box-shadow: 0 0 0 0.25rem rgba(var(--bs-primary-rgb), 0.15);
}

.pagina-empleados thead th {
  background: var(--bs-dark);
  color: #fff;
  font-size: 0.74rem;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  border: none;
}

</style>
