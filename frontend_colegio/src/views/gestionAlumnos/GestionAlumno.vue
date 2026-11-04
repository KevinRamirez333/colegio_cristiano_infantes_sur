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
import CrearAlumno from './CrearAlumno.vue';
import EditarAlumno from './EditarAlumno.vue';
import EncargadosDeAlumno from './EncargadosDeAlumno.vue';
import type {
  Alumno,
  DatosDesvincularEncargado,
  DatosEdicionAlumno,
  DatosNuevoAlumno,
  DatosVincularEncargado,
  EncargadoDeAlumno,
  EncargadoDisponible,
} from './tipos';
import { abrirModal } from '@/utils/modal';
import { formatearFecha } from '@/utils/formatearFecha';

const alumnos = ref<Alumno[]>([]);
const cargando = ref(false);
const error = ref('');

async function cargarAlumnos() {
  cargando.value = true;
  error.value = '';

  try {
    const response = await api.get('/alumnos');
    alumnos.value = response.data;
  } catch (err) {
    error.value = 'No se pudieron cargar los estudiantes';
  } finally {
    cargando.value = false;
  }
}

onMounted(() => {
  if (permisosService.puede('alumnos', 'ver')) {
    cargarAlumnos();
  }
});

const busqueda = ref('');
const filtroEstado = ref('');
const alumnoSeleccionado = ref<Alumno | null>(null);
const refCrearAlumno = ref<InstanceType<typeof CrearAlumno> | null>(null);
const refEditarAlumno = ref<InstanceType<typeof EditarAlumno> | null>(null);
const guardandoCreacion = ref(false);
const errorCreacion = ref<string | null>(null);
const guardandoEdicion = ref(false);
const errorEdicion = ref<string | null>(null);
const alumnoParaDesactivar = ref<Alumno | null>(null);
const refConfirmarDesactivacion = ref<InstanceType<typeof ModalAnularConMotivo> | null>(null);
const confirmandoDesactivacion = ref(false);
const errorDesactivacion = ref<string | null>(null);
const alumnoParaReactivar = ref<Alumno | null>(null);
const refConfirmarReactivacion = ref<InstanceType<typeof ModalAnularConMotivo> | null>(null);
const confirmandoReactivacion = ref(false);
const errorReactivacion = ref<string | null>(null);
const alumnoParaEncargados = ref<Alumno | null>(null);
const refEncargadosDeAlumno = ref<InstanceType<typeof EncargadosDeAlumno> | null>(null);
const catalogoEncargados = ref<EncargadoDisponible[]>([]);
const encargadosVinculadosAlumno = ref<EncargadoDeAlumno[]>([]);
const cargandoEncargadosVinculados = ref(false);
const guardandoEncargadoVinculado = ref(false);
const idDesvinculandoEncargado = ref<number | null>(null);
const errorEncargadosVinculados = ref<string | null>(null);

const refAvisoExito = ref<InstanceType<typeof AvisoExito> | null>(null);

const alumnosFiltrados = computed(() =>
  alumnos.value.filter((a) => {
    // La fecha se busca con el mismo formato que se ve en la tabla (DD/MM/YYYY), no con el
    // valor ISO que llega del backend.
    const fecha = a.fecha_nacimiento ? formatearFecha(String(a.fecha_nacimiento)) : '';
    const texto = `${a.nombre} ${a.apellido} ${a.cui ?? ''} ${a.id_alumno} ${fecha}`.toLowerCase();
    const coincideTexto = texto.includes(busqueda.value.toLowerCase());
    const coincideEstado = !filtroEstado.value || a.estado === filtroEstado.value;
    return coincideTexto && coincideEstado;
  }),
);

const totalActivos = computed(() => alumnos.value.filter((a) => a.estado === 'activo').length);
const totalInactivos = computed(() => alumnos.value.filter((a) => a.estado === 'inactivo').length);

const tarjetasEstadisticas = computed(() => [
  { etiqueta: 'Estudiantes Activos', valor: totalActivos.value, icono: 'bi-check-circle', clase: 'bg-success-subtle text-success' },
  { etiqueta: 'Estudiantes Inactivos', valor: totalInactivos.value, icono: 'bi-slash-circle', clase: 'bg-danger-subtle text-danger' },
  { etiqueta: 'Total de Estudiantes', valor: alumnos.value.length, icono: 'bi-mortarboard', clase: 'bg-warning-subtle text-warning-emphasis' },
]);

function abrirCreacion() {
  errorCreacion.value = null;
  abrirModal('modalCrearAlumno');
}

function abrirEdicion(alumno: Alumno) {
  errorEdicion.value = null;
  alumnoSeleccionado.value = alumno;
  abrirModal('modalEditarAlumno');
}

async function onGuardarAlumno(datos: DatosNuevoAlumno) {
  errorCreacion.value = null;
  guardandoCreacion.value = true;

  try {
    await api.post('/alumnos', {
      id_alumno: datos.id_alumno,
      nombre: datos.nombre,
      apellido: datos.apellido,
      cui: datos.cui || null,
      fecha_nacimiento: datos.fecha_nacimiento || null,
      genero: datos.genero || null,
      direccion: datos.direccion || null,
    });
    refCrearAlumno.value?.cerrar();
    await cargarAlumnos();
    refAvisoExito.value?.mostrar('Estudiante creado correctamente');
  } catch (err: any) {
    errorCreacion.value = err.response?.data?.message ?? 'No se pudo guardar el estudiante';
  } finally {
    guardandoCreacion.value = false;
  }
}

async function onEditarAlumno(datos: DatosEdicionAlumno) {
  errorEdicion.value = null;
  guardandoEdicion.value = true;

  try {
    await api.patch(`/alumnos/${datos.id_alumno}`, {
      nombre: datos.nombre,
      apellido: datos.apellido,
      cui: datos.cui || null,
      fecha_nacimiento: datos.fecha_nacimiento || null,
      genero: datos.genero || null,
      direccion: datos.direccion || null,
    });
    refEditarAlumno.value?.cerrar();
    await cargarAlumnos();
    refAvisoExito.value?.mostrar('Estudiante actualizado correctamente');
  } catch (err: any) {
    errorEdicion.value = err.response?.data?.message ?? 'No se pudo actualizar el estudiante';
  } finally {
    guardandoEdicion.value = false;
  }
}

// Tanto desactivar como reactivar piden motivo: el backend lo guarda en la bitácora.
function solicitarCambioEstadoAlumno(alumno: Alumno) {
  if (alumno.estado === 'activo') {
    errorDesactivacion.value = null;
    alumnoParaDesactivar.value = alumno;
    abrirModal('modalConfirmarDesactivarAlumno');
    return;
  }
  errorReactivacion.value = null;
  alumnoParaReactivar.value = alumno;
  abrirModal('modalConfirmarReactivarAlumno');
}

// Reactivar al estudiante NO reactiva su inscripción: si tiene una inactiva en el ciclo activo,
// el backend lo avisa y se le indica que la active en Gestión de Inscripciones.
async function confirmarReactivacionAlumno(datos: { motivo: string }) {
  if (!alumnoParaReactivar.value) {
    return;
  }
  confirmandoReactivacion.value = true;
  errorReactivacion.value = null;
  try {
    const response = await api.patch(`/alumnos/${alumnoParaReactivar.value.id_alumno}/estado`, {
      activo: true,
      motivo: datos.motivo,
    });
    await cargarAlumnos();
    refConfirmarReactivacion.value?.cerrar();
    if (response.data?.inscripcion_inactiva) {
      refAvisoExito.value?.mostrar(
        'Estudiante reactivado. Tiene una inscripción inactiva en el ciclo activo: debes activarla en Gestión de Inscripciones.',
        9000,
      );
    } else {
      refAvisoExito.value?.mostrar('Estudiante reactivado correctamente');
    }
  } catch (err: any) {
    errorReactivacion.value = err.response?.data?.message ?? 'No se pudo reactivar el estudiante';
  } finally {
    confirmandoReactivacion.value = false;
  }
}

// El backend exige el motivo y lo guarda en la bitácora junto con el estudiante y la fecha.
async function confirmarDesactivacionAlumno(datos: { motivo: string }) {
  if (!alumnoParaDesactivar.value) {
    return;
  }
  confirmandoDesactivacion.value = true;
  errorDesactivacion.value = null;
  try {
    await api.patch(`/alumnos/${alumnoParaDesactivar.value.id_alumno}/estado`, {
      activo: false,
      motivo: datos.motivo,
    });
    await cargarAlumnos();
    refConfirmarDesactivacion.value?.cerrar();
  } catch (err: any) {
    errorDesactivacion.value = err.response?.data?.message ?? 'No se pudo desactivar el estudiante';
  } finally {
    confirmandoDesactivacion.value = false;
  }
}

function abrirEncargadosDeAlumno(alumno: Alumno) {
  errorEncargadosVinculados.value = null;
  alumnoParaEncargados.value = alumno;
  abrirModal('modalEncargadosDeAlumno');
  cargarEncargadosVinculados(alumno.id_alumno);
}

async function cargarEncargadosVinculados(idAlumno: string) {
  cargandoEncargadosVinculados.value = true;
  errorEncargadosVinculados.value = null;

  try {
    const [resCatalogo, resVinculados] = await Promise.all([
      api.get('/encargados/selector'),
      api.get(`/alumnos/${idAlumno}/encargados`),
    ]);
    catalogoEncargados.value = resCatalogo.data;
    encargadosVinculadosAlumno.value = resVinculados.data;
  } catch (err) {
    errorEncargadosVinculados.value = 'No se pudieron cargar los encargados vinculados';
  } finally {
    cargandoEncargadosVinculados.value = false;
  }
}

async function onVincularEncargado(datos: DatosVincularEncargado) {
  errorEncargadosVinculados.value = null;
  guardandoEncargadoVinculado.value = true;

  try {
    await api.put(`/alumnos/${datos.id_alumno}/encargados/${datos.id_encargado}`);
    await Promise.all([cargarEncargadosVinculados(datos.id_alumno), cargarAlumnos()]);
    refAvisoExito.value?.mostrar('Encargado vinculado correctamente');
  } catch (err: any) {
    errorEncargadosVinculados.value = err.response?.data?.message ?? 'No se pudo vincular el encargado';
  } finally {
    guardandoEncargadoVinculado.value = false;
  }
}

async function onDesvincularEncargado(datos: DatosDesvincularEncargado) {
  idDesvinculandoEncargado.value = datos.id_encargado;
  errorEncargadosVinculados.value = null;

  try {
    await api.patch(`/alumnos/${datos.id_alumno}/encargados/${datos.id_encargado}/estado`, {
      motivo: datos.motivo,
    });
    await Promise.all([cargarEncargadosVinculados(datos.id_alumno), cargarAlumnos()]);
    refEncargadosDeAlumno.value?.terminarDesvinculacion();
    refAvisoExito.value?.mostrar('Encargado desvinculado correctamente');
  } catch (err: any) {
    errorEncargadosVinculados.value = err.response?.data?.message ?? 'No se pudo desvincular el encargado';
  } finally {
    idDesvinculandoEncargado.value = null;
  }
}
</script>

<template>
  <div class="pagina-alumnos min-vh-100 bg-light">
    <AvisoExito ref="refAvisoExito" />

    <div class="container-fluid p-4">
      <div class="mb-4">
        <h1 class="fuente-marca fs-4 text-dark mb-1">Gestión de Estudiantes</h1>
        <p class="text-secondary mb-0">Crear, modificar y desactivar los estudiantes del colegio.</p>
      </div>

      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div v-if="permisosService.puede('alumnos', 'ver')" class="d-flex flex-wrap gap-2">
          <CampoBusquedaTabla v-model="busqueda" placeholder="Buscar por nombre, CUI, código o fecha…" />
          <select v-model="filtroEstado" class="form-select" style="max-width: 180px">
            <option value="">Todos los estados</option>
            <option value="activo">Activos</option>
            <option value="inactivo">Inactivos</option>
          </select>
        </div>
        <button
          v-if="permisosService.puede('alumnos', 'crear')"
          type="button"
          class="btn btn-primary"
          @click="abrirCreacion"
        >
          <i class="bi bi-plus-lg me-1"></i>Nuevo Estudiante
        </button>
      </div>

      <AvisoError :mensaje="error" variante="pagina" />

      <div v-if="!permisosService.puede('alumnos', 'ver')" class="alert alert-secondary">
        No tienes permiso para ver el listado de estudiantes.
      </div>

      <template v-else>
      <TarjetasEstadisticas :tarjetas="tarjetasEstadisticas" />

      <TablaListado
        :items="alumnosFiltrados"
        :cargando="cargando"
        :cantidad-columnas="9"
        nombre-entidad-plural="estudiantes"
        :total-sin-filtrar="alumnos.length"
        :total-activos="totalActivos"
        :total-inactivos="totalInactivos"
      >
        <template #encabezado>
          <tr>
            <th>Código Personal</th>
            <th>Nombre completo</th>
            <th>CUI</th>
            <th>Fecha Nacimiento</th>
            <th>Género</th>
            <th>Dirección</th>
            <th>Encargados</th>
            <th>Estado</th>
            <th class="text-center">Acciones</th>
          </tr>
        </template>
        <template #fila="{ item: alumno }">
          <tr>
            <td class="fw-semibold text-dark">{{ alumno.id_alumno }}</td>
            <td>{{ alumno.nombre }} {{ alumno.apellido }}</td>
            <td>{{ alumno.cui || '—' }}</td>
            <td>{{ alumno.fecha_nacimiento ? formatearFecha(String(alumno.fecha_nacimiento)) : '—' }}</td>
            <td>{{ alumno.genero === 'M' ? 'Masculino' : alumno.genero === 'F' ? 'Femenino' : '—' }}</td>
            <td>{{ alumno.direccion || '—' }}</td>
            <td>{{ alumno.encargados || '—' }}</td>
            <td>
              <span
                class="badge rounded-pill"
                :class="alumno.estado === 'activo' ? 'bg-success-subtle text-success' : 'bg-danger-subtle text-danger'"
              >
                {{ alumno.estado === 'activo' ? 'ACTIVO' : 'INACTIVO' }}
              </span>
            </td>
            <td class="text-center">
              <div class="btn-group" role="group">
                <button
                  v-if="permisosService.puede('alumnos', 'editar')"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  title="Editar"
                  @click="abrirEdicion(alumno)"
                >
                  <i class="bi bi-pencil"></i>
                </button>
                <button
                  v-if="permisosService.puede('alumnos', alumno.estado === 'activo' ? 'desactivar' : 'activar')"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  :title="alumno.estado === 'activo' ? 'Desactivar' : 'Activar'"
                  @click="solicitarCambioEstadoAlumno(alumno)"
                >
                  <i class="bi" :class="alumno.estado === 'activo' ? 'bi-slash-circle' : 'bi-check-circle'"></i>
                </button>
                <button
                  v-if="permisosService.puede('alumnos', 'gestionar-encargados')"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  title="Encargados"
                  @click="abrirEncargadosDeAlumno(alumno)"
                >
                  <i class="bi bi-people"></i>
                </button>
              </div>
            </td>
          </tr>
        </template>
      </TablaListado>
      </template>
    </div>

    <CrearAlumno
      ref="refCrearAlumno"
      :guardando="guardandoCreacion"
      :error="errorCreacion"
      @guardar="onGuardarAlumno"
    />

    <EditarAlumno
      ref="refEditarAlumno"
      :alumno="alumnoSeleccionado"
      :guardando="guardandoEdicion"
      :error="errorEdicion"
      @guardar="onEditarAlumno"
    />

    <EncargadosDeAlumno
      ref="refEncargadosDeAlumno"
      :alumno="alumnoParaEncargados"
      :catalogo="catalogoEncargados"
      :vinculados="encargadosVinculadosAlumno"
      :cargando="cargandoEncargadosVinculados"
      :guardando="guardandoEncargadoVinculado"
      :id-desactivando="idDesvinculandoEncargado"
      :error="errorEncargadosVinculados"
      @vincular="onVincularEncargado"
      @desvincular="onDesvincularEncargado"
    />

    <ModalAnularConMotivo
      id="modalConfirmarDesactivarAlumno"
      ref="refConfirmarDesactivacion"
      icono="bi-slash-circle"
      titulo="Desactivar Estudiante"
      texto-anular="Desactivar"
      texto-procesando="Desactivando…"
      etiqueta-motivo="Motivo de la desactivación"
      placeholder-motivo="Ej. el estudiante se retiró del colegio"
      ayuda-motivo="Queda registro de este motivo y de quién desactivó al estudiante."
      :guardando="confirmandoDesactivacion"
      :error="errorDesactivacion"
      @confirmar="confirmarDesactivacionAlumno"
    >
      <p v-if="alumnoParaDesactivar" class="mb-0">
        ¿Deseas desactivar al estudiante
        <strong>{{ alumnoParaDesactivar.nombre }} {{ alumnoParaDesactivar.apellido }}</strong
        >? Podrás reactivarlo más adelante. Si tiene una inscripción en el ciclo activo, también se
        desactivará.
      </p>
    </ModalAnularConMotivo>

    <ModalAnularConMotivo
      id="modalConfirmarReactivarAlumno"
      ref="refConfirmarReactivacion"
      icono="bi-arrow-counterclockwise"
      titulo="Reactivar Estudiante"
      texto-anular="Reactivar"
      texto-procesando="Reactivando…"
      etiqueta-motivo="Motivo de la reactivación"
      placeholder-motivo="Ej. el estudiante regresó al colegio"
      ayuda-motivo="Queda registro de este motivo y de quién reactivó al estudiante."
      :guardando="confirmandoReactivacion"
      :error="errorReactivacion"
      @confirmar="confirmarReactivacionAlumno"
    >
      <p v-if="alumnoParaReactivar" class="mb-0">
        ¿Deseas reactivar al estudiante
        <strong>{{ alumnoParaReactivar.nombre }} {{ alumnoParaReactivar.apellido }}</strong
        >? Su inscripción no se reactiva sola: si tiene una inactiva en el ciclo activo, deberás activarla en
        Gestión de Inscripciones.
      </p>
    </ModalAnularConMotivo>
  </div>
</template>

<style scoped>
/* La paleta institucional (--bs-primary/--bs-dark/etc.) ya no se redeclara
   aquí: vive una sola vez en src/assets/tema.css (:root) y se hereda. */
.pagina-alumnos {
  font-family: 'Source Sans 3', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  color: #1f2937;
}

.fuente-marca {
  font-family: Merriweather, Georgia, serif;
}

.pagina-alumnos .btn-primary {
  --bs-btn-bg: var(--bs-primary);
  --bs-btn-border-color: var(--bs-primary);
  --bs-btn-hover-bg: var(--bs-dark);
  --bs-btn-hover-border-color: var(--bs-dark);
}

.pagina-alumnos .btn-outline-secondary {
  --bs-btn-color: var(--bs-dark);
  --bs-btn-hover-bg: var(--bs-dark);
  --bs-btn-hover-border-color: var(--bs-dark);
}

.pagina-alumnos .form-control:focus,
.pagina-alumnos .form-select:focus {
  border-color: var(--bs-primary);
  box-shadow: 0 0 0 0.25rem rgba(var(--bs-primary-rgb), 0.15);
}

.pagina-alumnos thead th {
  background: var(--bs-dark);
  color: #fff;
  font-size: 0.74rem;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  border: none;
}
</style>
