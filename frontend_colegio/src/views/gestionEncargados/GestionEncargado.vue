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
import EvitarAutoCompletado from '@/components/camposInformacion/EvitarAutoCompletado.vue';
import CrearEncargado from './CrearEncargado.vue';
import EditarEncargado from './EditarEncargado.vue';
import AlumnosDeEncargado from './AlumnosDeEncargado.vue';
import ModalReporteEncargadosGrado from './ModalReporteEncargadosGrado.vue';
import type {
  AlumnoDeEncargado,
  AlumnoDisponible,
  DatosDesvincularAlumno,
  DatosEdicionEncargado,
  DatosNuevoEncargado,
  DatosVincularAlumno,
  Encargado,
  FiltrosReporteEncargadosGrado,
  GradoOpcionReporte,
  SeccionCatalogoReporte,
} from './tipos';
import { abrirModal } from '@/utils/modal';
import { descargarBlob, extraerNombreArchivo, obtenerMensajeErrorDeBlob } from '@/utils/descargaBlob';

const encargados = ref<Encargado[]>([]);
const cargando = ref(false);
const error = ref('');

async function cargarEncargados() {
  cargando.value = true;
  error.value = '';

  try {
    const response = await api.get('/encargados');
    encargados.value = response.data;
  } catch (err) {
    error.value = 'No se pudieron cargar los encargados';
  } finally {
    cargando.value = false;
  }
}

// Catálogos de grados/secciones solo para el modal del reporte de contactos, cargados
// una sola vez al entrar a la pantalla (mismo criterio que ReporteAlumnosInscritos.vue).
const gradosCatalogo = ref<GradoOpcionReporte[]>([]);
async function cargarGrados() {
  try {
    const response = await api.get('/grados/selector');
    gradosCatalogo.value = response.data.map((g: any) => ({ id_grado: g.id_grado, grado: g.nombre, nivel: g.nivel }));
  } catch {
    gradosCatalogo.value = [];
  }
}

// Este catálogo no es el listado plano de /secciones (el catálogo de nombres "A"/"B"/"C"):
// es la combinación grado+sección del ciclo activo (grado_seccion), la única forma de
// saber qué secciones ofrece CADA grado este ciclo. Por eso se pide a /asignacion-secciones
// y no a /secciones.
async function obtenerIdCicloActivo(): Promise<number | null> {
  try {
    const response = await api.get('/ciclo-escolar');
    return response.data.find((c: any) => c.estado === 'activo')?.id_ciclo ?? null;
  } catch {
    return null;
  }
}

const seccionesCatalogo = ref<SeccionCatalogoReporte[]>([]);
async function cargarSecciones() {
  try {
    const idCiclo = await obtenerIdCicloActivo();
    if (!idCiclo) {
      seccionesCatalogo.value = [];
      return;
    }
    const response = await api.get('/asignacion-secciones', { params: { id_ciclo: idCiclo } });
    seccionesCatalogo.value = response.data.map((gs: any) => ({
      id_grado_seccion: gs.id_grado_seccion,
      id_grado: gs.id_grado,
      nombre: gs.seccion,
      estado: gs.estado,
    }));
  } catch {
    seccionesCatalogo.value = [];
  }
}

onMounted(() => {
  if (permisosService.puede('encargados', 'ver')) {
    cargarEncargados();
  }
  if (permisosService.puede('encargados', 'reporte-contactos')) {
    cargarGrados();
    cargarSecciones();
  }
});

const busqueda = ref('');
const filtroEstado = ref('');
const encargadoSeleccionado = ref<Encargado | null>(null);
const refCrearEncargado = ref<InstanceType<typeof CrearEncargado> | null>(null);
const refEditarEncargado = ref<InstanceType<typeof EditarEncargado> | null>(null);
const guardandoCreacion = ref(false);
const errorCreacion = ref<string | null>(null);
const guardandoEdicion = ref(false);
const errorEdicion = ref<string | null>(null);
const idCambiandoEstado = ref<number | null>(null);
const encargadoParaDesactivar = ref<Encargado | null>(null);
const refConfirmarDesactivacion = ref<InstanceType<typeof ModalAnularConMotivo> | null>(null);
const confirmandoDesactivacion = ref(false);
const errorDesactivacion = ref<string | null>(null);
const encargadoParaAlumnos = ref<Encargado | null>(null);
const refAlumnosDeEncargado = ref<InstanceType<typeof AlumnosDeEncargado> | null>(null);
const catalogoAlumnos = ref<AlumnoDisponible[]>([]);
const alumnosVinculadosEncargado = ref<AlumnoDeEncargado[]>([]);
const cargandoAlumnosVinculados = ref(false);
const guardandoAlumnoVinculado = ref(false);
const idDesvinculandoAlumno = ref<string | null>(null);
const errorAlumnosVinculados = ref<string | null>(null);

const refAvisoExito = ref<InstanceType<typeof AvisoExito> | null>(null);

const encargadosFiltrados = computed(() =>
  encargados.value.filter((e) => {
    const texto = `${e.nombre} ${e.apellido}`.toLowerCase();
    const coincideTexto = texto.includes(busqueda.value.toLowerCase());
    const coincideEstado = !filtroEstado.value || e.estado === filtroEstado.value;
    return coincideTexto && coincideEstado;
  }),
);

const totalActivos = computed(() => encargados.value.filter((e) => e.estado === 'activo').length);
const totalInactivos = computed(() => encargados.value.filter((e) => e.estado === 'inactivo').length);

const tarjetasEstadisticas = computed(() => [
  { etiqueta: 'Encargados Activos', valor: totalActivos.value, icono: 'bi-check-circle', clase: 'bg-success-subtle text-success' },
  { etiqueta: 'Encargados Inactivos', valor: totalInactivos.value, icono: 'bi-slash-circle', clase: 'bg-danger-subtle text-danger' },
  { etiqueta: 'Total de Encargados', valor: encargados.value.length, icono: 'bi-people', clase: 'bg-warning-subtle text-warning-emphasis' },
]);

function abrirCreacion() {
  errorCreacion.value = null;
  abrirModal('modalCrearEncargado');
}

function abrirEdicion(encargado: Encargado) {
  errorEdicion.value = null;
  encargadoSeleccionado.value = encargado;
  abrirModal('modalEditarEncargado');
}

async function onGuardarEncargado(datos: DatosNuevoEncargado) {
  errorCreacion.value = null;
  guardandoCreacion.value = true;

  try {
    await api.post('/encargados', {
      nombre: datos.nombre,
      apellido: datos.apellido,
      dpi: datos.dpi,
      telefono: datos.telefono || null,
      direccion: datos.direccion || null,
    });
    refCrearEncargado.value?.cerrar();
    await cargarEncargados();
    refAvisoExito.value?.mostrar('Encargado creado correctamente');
  } catch (err: any) {
    errorCreacion.value = err.response?.data?.message ?? 'No se pudo guardar el encargado';
  } finally {
    guardandoCreacion.value = false;
  }
}

async function onEditarEncargado(datos: DatosEdicionEncargado) {
  errorEdicion.value = null;
  guardandoEdicion.value = true;

  try {
    await api.patch(`/encargados/${datos.id_encargado}`, {
      nombre: datos.nombre,
      apellido: datos.apellido,
      dpi: datos.dpi,
      telefono: datos.telefono || null,
      direccion: datos.direccion || null,
    });
    refEditarEncargado.value?.cerrar();
    await cargarEncargados();
    refAvisoExito.value?.mostrar('Encargado actualizado correctamente');
  } catch (err: any) {
    errorEdicion.value = err.response?.data?.message ?? 'No se pudo actualizar el encargado';
  } finally {
    guardandoEdicion.value = false;
  }
}

async function activarEncargado(encargado: Encargado) {
  idCambiandoEstado.value = encargado.id_encargado;
  error.value = '';

  try {
    await api.patch(`/encargados/${encargado.id_encargado}/estado`, { activo: true });
    await cargarEncargados();
  } catch (err: any) {
    error.value = err.response?.data?.message ?? 'No se pudo cambiar el estado del encargado';
  } finally {
    idCambiandoEstado.value = null;
  }
}

// Reactivar un encargado no pide confirmación ni motivo (acción de bajo riesgo); desactivarlo
// sí, mismo criterio que gestionUsuarios.vue.
function solicitarCambioEstadoEncargado(encargado: Encargado) {
  if (encargado.estado === 'activo') {
    errorDesactivacion.value = null;
    encargadoParaDesactivar.value = encargado;
    abrirModal('modalConfirmarDesactivarEncargado');
    return;
  }
  activarEncargado(encargado);
}

// El backend exige el motivo y lo guarda en la bitácora junto con el encargado y la fecha.
async function confirmarDesactivacionEncargado(datos: { motivo: string }) {
  if (!encargadoParaDesactivar.value) {
    return;
  }
  confirmandoDesactivacion.value = true;
  errorDesactivacion.value = null;
  try {
    await api.patch(`/encargados/${encargadoParaDesactivar.value.id_encargado}/estado`, {
      activo: false,
      motivo: datos.motivo,
    });
    await cargarEncargados();
    refConfirmarDesactivacion.value?.cerrar();
  } catch (err: any) {
    errorDesactivacion.value = err.response?.data?.message ?? 'No se pudo desactivar el encargado';
  } finally {
    confirmandoDesactivacion.value = false;
  }
}

function abrirAlumnosDeEncargado(encargado: Encargado) {
  errorAlumnosVinculados.value = null;
  encargadoParaAlumnos.value = encargado;
  abrirModal('modalAlumnosDeEncargado');
  cargarAlumnosVinculados(encargado.id_encargado);
}

async function cargarAlumnosVinculados(idEncargado: number) {
  cargandoAlumnosVinculados.value = true;
  errorAlumnosVinculados.value = null;

  try {
    const [resCatalogo, resVinculados] = await Promise.all([
      api.get('/alumnos/selector'),
      api.get(`/encargados/${idEncargado}/alumnos`),
    ]);
    catalogoAlumnos.value = resCatalogo.data;
    alumnosVinculadosEncargado.value = resVinculados.data;
  } catch (err) {
    errorAlumnosVinculados.value = 'No se pudieron cargar los alumnos vinculados';
  } finally {
    cargandoAlumnosVinculados.value = false;
  }
}

async function onVincularAlumno(datos: DatosVincularAlumno) {
  errorAlumnosVinculados.value = null;
  guardandoAlumnoVinculado.value = true;

  try {
    await api.put(`/alumnos/${datos.id_alumno}/encargados/${datos.id_encargado}`);
    await Promise.all([cargarAlumnosVinculados(datos.id_encargado), cargarEncargados()]);
    refAvisoExito.value?.mostrar('Alumno vinculado correctamente');
  } catch (err: any) {
    errorAlumnosVinculados.value = err.response?.data?.message ?? 'No se pudo vincular el alumno';
  } finally {
    guardandoAlumnoVinculado.value = false;
  }
}

async function onDesvincularAlumno(datos: DatosDesvincularAlumno) {
  idDesvinculandoAlumno.value = datos.id_alumno;
  errorAlumnosVinculados.value = null;

  try {
    await api.patch(`/alumnos/${datos.id_alumno}/encargados/${datos.id_encargado}/estado`, {
      motivo: datos.motivo,
    });
    await Promise.all([cargarAlumnosVinculados(datos.id_encargado), cargarEncargados()]);
    refAlumnosDeEncargado.value?.terminarDesvinculacion();
    refAvisoExito.value?.mostrar('Alumno desvinculado correctamente');
  } catch (err: any) {
    errorAlumnosVinculados.value = err.response?.data?.message ?? 'No se pudo desvincular el alumno';
  } finally {
    idDesvinculandoAlumno.value = null;
  }
}

const refModalReporteEncargadosGrado = ref<InstanceType<typeof ModalReporteEncargadosGrado> | null>(null);
const generandoReporte = ref(false);
const errorReporte = ref<string | null>(null);

async function generarReporteEncargadosGrado(filtros: FiltrosReporteEncargadosGrado) {
  errorReporte.value = null;
  generandoReporte.value = true;

  try {
    const fechaGeneracion = new Date().toLocaleString();

    const response = await api.get('/encargados/reportes/contactos', {
      params: {
        idGrado: filtros.idGrado,
        idGradoSeccion: filtros.idGradoSeccion ?? undefined,
        fechaGeneracion,
      },
      responseType: 'blob',
    });

    const nombreArchivo =
      extraerNombreArchivo(response.headers['content-disposition']) ?? `encargados-grado-${filtros.idGrado}.pdf`;

    descargarBlob(new Blob([response.data], { type: 'application/pdf' }), nombreArchivo);
    refModalReporteEncargadosGrado.value?.cerrar();
  } catch (err) {
    errorReporte.value = await obtenerMensajeErrorDeBlob(err, 'No se pudo generar el reporte');
  } finally {
    generandoReporte.value = false;
  }
}
</script>

<template>
  <div class="pagina-encargados min-vh-100 bg-light">
    <!-- Campos señuelo: evitan que Chrome rellene el buscador con el usuario guardado del sistema. -->
    <EvitarAutoCompletado />
    <AvisoExito ref="refAvisoExito" />

    <div class="container-fluid p-4">
      <div class="mb-4">
        <h1 class="fuente-marca fs-4 text-dark mb-1">Gestión de Padres o Encargados</h1>
        <p class="text-secondary mb-0">Crear, modificar y desactivar los encargados de los estudiantes.</p>
      </div>

      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div v-if="permisosService.puede('encargados', 'ver')" class="d-flex flex-wrap gap-2">
          <CampoBusquedaTabla v-model="busqueda" placeholder="Buscar por nombre o apellido…" />
          <select v-model="filtroEstado" class="form-select" style="max-width: 180px">
            <option value="">Todos los estados</option>
            <option value="activo">Activos</option>
            <option value="inactivo">Inactivos</option>
          </select>
        </div>
        <div class="d-flex gap-2">
          <button
            v-if="permisosService.puede('encargados', 'reporte-contactos')"
            type="button"
            class="btn btn-outline-primary"
            @click="abrirModal('modalReporteEncargadosGrado')"
          >
            <i class="bi bi-file-earmark-pdf me-1"></i>Generar Reporte
          </button>
          <button
            v-if="permisosService.puede('encargados', 'crear')"
            type="button"
            class="btn btn-primary"
            @click="abrirCreacion"
          >
            <i class="bi bi-plus-lg me-1"></i>Nuevo Encargado
          </button>
        </div>
      </div>

      <AvisoError :mensaje="error" variante="pagina" />

      <div v-if="!permisosService.puede('encargados', 'ver')" class="alert alert-secondary">
        No tienes permiso para ver el listado de encargados.
      </div>

      <template v-else>
      <TarjetasEstadisticas :tarjetas="tarjetasEstadisticas" />

      <TablaListado
        :items="encargadosFiltrados"
        :cargando="cargando"
        :cantidad-columnas="7"
        nombre-entidad-plural="encargados"
        :total-sin-filtrar="encargados.length"
        :total-activos="totalActivos"
        :total-inactivos="totalInactivos"
      >
        <template #encabezado>
          <tr>
            <th>Nombre</th>
            <th>Apellido</th>
            <th>DPI</th>
            <th>Teléfono</th>
            <th>Dirección</th>
            <th>Alumnos</th>
            <th>Estado</th>
            <th class="text-center">Acciones</th>
          </tr>
        </template>
        <template #fila="{ item: encargado }">
          <tr>
            <td class="fw-semibold text-dark">{{ encargado.nombre }}</td>
            <td>{{ encargado.apellido }}</td>
            <td>{{ encargado.dpi }}</td>
            <td>{{ encargado.telefono || '—' }}</td>
            <td>{{ encargado.direccion || '—' }}</td>
            <td>{{ encargado.alumnos || '—' }}</td>
            <td>
              <span
                class="badge rounded-pill"
                :class="encargado.estado === 'activo' ? 'bg-success-subtle text-success' : 'bg-danger-subtle text-danger'"
              >
                {{ encargado.estado === 'activo' ? 'ACTIVO' : 'INACTIVO' }}
              </span>
            </td>
            <td class="text-center">
              <div class="btn-group" role="group">
                <button
                  v-if="permisosService.puede('encargados', 'editar')"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  title="Editar"
                  @click="abrirEdicion(encargado)"
                >
                  <i class="bi bi-pencil"></i>
                </button>
                <button
                  v-if="permisosService.puede('encargados', encargado.estado === 'activo' ? 'desactivar' : 'activar')"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  :title="encargado.estado === 'activo' ? 'Desactivar' : 'Activar'"
                  :disabled="idCambiandoEstado === encargado.id_encargado"
                  @click="solicitarCambioEstadoEncargado(encargado)"
                >
                  <i class="bi" :class="encargado.estado === 'activo' ? 'bi-slash-circle' : 'bi-check-circle'"></i>
                </button>
                <button
                  v-if="permisosService.puede('encargados', 'gestionar-alumnos')"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  title="Alumnos vinculados"
                  @click="abrirAlumnosDeEncargado(encargado)"
                >
                  <i class="bi bi-mortarboard"></i>
                </button>
              </div>
            </td>
          </tr>
        </template>
      </TablaListado>
      </template>
    </div>

    <CrearEncargado
      ref="refCrearEncargado"
      :guardando="guardandoCreacion"
      :error="errorCreacion"
      @guardar="onGuardarEncargado"
    />

    <EditarEncargado
      ref="refEditarEncargado"
      :encargado="encargadoSeleccionado"
      :guardando="guardandoEdicion"
      :error="errorEdicion"
      @guardar="onEditarEncargado"
    />

    <AlumnosDeEncargado
      ref="refAlumnosDeEncargado"
      :encargado="encargadoParaAlumnos"
      :catalogo="catalogoAlumnos"
      :vinculados="alumnosVinculadosEncargado"
      :cargando="cargandoAlumnosVinculados"
      :guardando="guardandoAlumnoVinculado"
      :id-desactivando="idDesvinculandoAlumno"
      :error="errorAlumnosVinculados"
      @vincular="onVincularAlumno"
      @desvincular="onDesvincularAlumno"
    />

    <ModalAnularConMotivo
      id="modalConfirmarDesactivarEncargado"
      ref="refConfirmarDesactivacion"
      icono="bi-slash-circle"
      titulo="Desactivar Encargado"
      texto-anular="Desactivar"
      texto-procesando="Desactivando…"
      etiqueta-motivo="Motivo de la desactivación"
      placeholder-motivo="Ej. el encargado ya no tiene estudiantes en el colegio"
      ayuda-motivo="Queda registro de este motivo y de quién desactivó al encargado."
      :guardando="confirmandoDesactivacion"
      :error="errorDesactivacion"
      @confirmar="confirmarDesactivacionEncargado"
    >
      <p v-if="encargadoParaDesactivar" class="mb-0">
        ¿Deseas desactivar al encargado
        <strong>{{ encargadoParaDesactivar.nombre }} {{ encargadoParaDesactivar.apellido }}</strong
        >? Podrás reactivarlo más adelante.
      </p>
    </ModalAnularConMotivo>

    <ModalReporteEncargadosGrado
      ref="refModalReporteEncargadosGrado"
      :grados-catalogo="gradosCatalogo"
      :secciones-catalogo="seccionesCatalogo"
      :guardando="generandoReporte"
      :error="errorReporte"
      @generar="generarReporteEncargadosGrado"
    />
  </div>
</template>

<style scoped>
/* La paleta institucional (--bs-primary/--bs-dark/etc.) ya no se redeclara
   aquí: vive una sola vez en src/assets/tema.css (:root) y se hereda. */
.pagina-encargados {
  font-family: 'Source Sans 3', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  color: #1f2937;
}

.fuente-marca {
  font-family: Merriweather, Georgia, serif;
}

.pagina-encargados .btn-primary {
  --bs-btn-bg: var(--bs-primary);
  --bs-btn-border-color: var(--bs-primary);
  --bs-btn-hover-bg: var(--bs-dark);
  --bs-btn-hover-border-color: var(--bs-dark);
}

.pagina-encargados .btn-outline-secondary {
  --bs-btn-color: var(--bs-dark);
  --bs-btn-hover-bg: var(--bs-dark);
  --bs-btn-hover-border-color: var(--bs-dark);
}

.pagina-encargados .form-control:focus,
.pagina-encargados .form-select:focus {
  border-color: var(--bs-primary);
  box-shadow: 0 0 0 0.25rem rgba(var(--bs-primary-rgb), 0.15);
}

.pagina-encargados thead th {
  background: var(--bs-dark);
  color: #fff;
  font-size: 0.74rem;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  border: none;
}
</style>
