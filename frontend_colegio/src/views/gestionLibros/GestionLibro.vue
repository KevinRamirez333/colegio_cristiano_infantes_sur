<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import api from '@/services/api';
import permisosService from '@/services/permisos.service';
import AvisoExito from '@/components/alertas/AvisoExito.vue';
import AvisoError from '@/components/alertas/AvisoError.vue';
import TarjetasEstadisticas from '@/components/tarjetas/TarjetasEstadisticas.vue';
import TablaListado from '@/components/tablas/TablaListado.vue';
import CampoBusquedaTabla from '@/components/tablas/CampoBusquedaTabla.vue';
import ModalConfirmacion from '@/components/modales/ModalConfirmacion.vue';
import CrearLibro from './CrearLibro.vue';
import EditarLibro from './EditarLibro.vue';
import GradosDeLibro from './GradosDeLibro.vue';
import ModalMovimientoExistencia from '@/components/modales/ModalMovimientoExistencia.vue';
import type { DatosMovimientoExistencia } from '@/components/modales/tiposModales';
import HistorialPrecioLibro from './HistorialPrecioLibro.vue';
import type {
  EditorialOpcion,
  Libro,
  DatosEdicionLibro,
  DatosNuevoLibro,
  GradoDeLibro,
  GradoDisponible,
  DatosAsignarGrado,
  DatosDesactivarGrado,
  HistorialPrecioLibro as HistorialPrecio,
} from './tipos';
import { abrirModal } from '@/utils/modal';
import { capitalizarTexto } from '@/utils/capitalizarTexto';
import { descargarBlob, extraerNombreArchivo, obtenerMensajeErrorDeBlob } from '@/utils/descargaBlob';

const libros = ref<Libro[]>([]);
const cargando = ref(false);
const error = ref('');

async function cargarLibros() {
  cargando.value = true;
  error.value = '';

  try {
    const response = await api.get('/libros');
    libros.value = response.data;
  } catch (err) {
    error.value = 'No se pudieron cargar los libros';
  } finally {
    cargando.value = false;
  }
}

const editoriales = ref<EditorialOpcion[]>([]);

async function cargarEditoriales() {
  try {
    const response = await api.get('/editoriales');
    editoriales.value = response.data as EditorialOpcion[];
  } catch (err) {
    // El catálogo solo puebla el selector de editorial de los formularios; si falla, el
    // selector queda vacío y el backend rechazará el guardado (la editorial es obligatoria).
  }
}

const gradosDisponibles = ref<GradoDisponible[]>([]);

async function cargarGradosDisponibles() {
  try {
    const response = await api.get('/grados/selector');
    gradosDisponibles.value = response.data as GradoDisponible[];
  } catch (err) {
    // El catálogo de grados es solo para poblar el buscador del modal de vinculación; si
    // falla, el buscador simplemente queda sin opciones y no bloquea el resto de la pantalla.
  }
}

onMounted(() => {
  if (permisosService.puede('libros', 'ver')) {
    cargarLibros();
  }
  if (permisosService.puede('libros', 'crear') || permisosService.puede('libros', 'editar')) {
    cargarEditoriales();
  }
  if (permisosService.puede('libros', 'gestionar-grados')) {
    cargarGradosDisponibles();
  }
});

const busqueda = ref('');
const filtroEstado = ref('');
const libroSeleccionado = ref<Libro | null>(null);
const refCrearLibro = ref<InstanceType<typeof CrearLibro> | null>(null);
const refEditarLibro = ref<InstanceType<typeof EditarLibro> | null>(null);
const guardandoCreacion = ref(false);
const errorCreacion = ref<string | null>(null);
const guardandoEdicion = ref(false);
const errorEdicion = ref<string | null>(null);
const idCambiandoEstado = ref<number | null>(null);
const libroParaDesactivar = ref<Libro | null>(null);
const refConfirmarDesactivacion = ref<InstanceType<typeof ModalConfirmacion> | null>(null);
const confirmandoDesactivacion = ref(false);

const refAvisoExito = ref<InstanceType<typeof AvisoExito> | null>(null);

const refGradosDeLibro = ref<InstanceType<typeof GradosDeLibro> | null>(null);
const libroSeleccionadoGrados = ref<Libro | null>(null);
const gradosDelLibro = ref<GradoDeLibro[]>([]);
const cargandoGradosDelLibro = ref(false);
const guardandoGradoDelLibro = ref(false);
const errorGradosDelLibro = ref<string | null>(null);
const idDesactivandoGradoDelLibro = ref<number | null>(null);

const generandoReporteInventario = ref(false);

async function generarReporteInventario() {
  error.value = '';
  generandoReporteInventario.value = true;

  try {
    const fechaGeneracion = new Date().toLocaleString();

    const response = await api.get('/libros/reportes/inventario', {
      params: { fechaGeneracion },
      responseType: 'blob',
    });

    const nombreArchivo =
      extraerNombreArchivo(response.headers['content-disposition']) ?? 'reporte-inventario-libros.pdf';

    descargarBlob(new Blob([response.data], { type: 'application/pdf' }), nombreArchivo);
  } catch (err) {
    error.value = await obtenerMensajeErrorDeBlob(err, 'No se pudo generar el reporte');
  } finally {
    generandoReporteInventario.value = false;
  }
}

const librosFiltrados = computed(() =>
  libros.value.filter((l) => {
    const coincideTexto = l.nombre.toLowerCase().includes(busqueda.value.toLowerCase());
    const coincideEstado = !filtroEstado.value || l.estado === filtroEstado.value;
    return coincideTexto && coincideEstado;
  }),
);

const totalActivos = computed(() => libros.value.filter((l) => l.estado === 'activo').length);
const totalInactivos = computed(() => libros.value.filter((l) => l.estado === 'inactivo').length);

const tarjetasEstadisticas = computed(() => [
  { etiqueta: 'Libros Activos', valor: totalActivos.value, icono: 'bi-check-circle', clase: 'bg-success-subtle text-success' },
  { etiqueta: 'Libros Inactivos', valor: totalInactivos.value, icono: 'bi-slash-circle', clase: 'bg-danger-subtle text-danger' },
  { etiqueta: 'Total de Libros', valor: libros.value.length, icono: 'bi-book', clase: 'bg-warning-subtle text-warning-emphasis' },
]);

function abrirCreacion() {
  errorCreacion.value = null;
  abrirModal('modalCrearLibro');
}

function abrirEdicion(libro: Libro) {
  errorEdicion.value = null;
  libroSeleccionado.value = libro;
  abrirModal('modalEditarLibro');
}

async function onGuardarLibro(datos: DatosNuevoLibro) {
  errorCreacion.value = null;
  guardandoCreacion.value = true;

  try {
    await api.post('/libros', {
      nombre: datos.nombre,
      descripcion: datos.descripcion,
      monto: datos.monto,
      existencias: datos.existencias,
      id_editorial: datos.id_editorial,
    });
    refCrearLibro.value?.cerrar();
    await cargarLibros();
    refAvisoExito.value?.mostrar('Libro creado correctamente');
  } catch (err: any) {
    errorCreacion.value = err.response?.data?.message ?? 'No se pudo guardar el libro';
  } finally {
    guardandoCreacion.value = false;
  }
}

async function onEditarLibro(datos: DatosEdicionLibro) {
  errorEdicion.value = null;
  guardandoEdicion.value = true;

  try {
    await api.patch(`/libros/${datos.id_libro}`, {
      nombre: datos.nombre,
      descripcion: datos.descripcion,
      monto: datos.monto,
      id_editorial: datos.id_editorial,
      motivo: datos.motivo,
    });
    refEditarLibro.value?.cerrar();
    await cargarLibros();
    refAvisoExito.value?.mostrar('Libro actualizado correctamente');
  } catch (err: any) {
    errorEdicion.value = err.response?.data?.message ?? 'No se pudo actualizar el libro';
  } finally {
    guardandoEdicion.value = false;
  }
}

// --- Entradas y salidas de existencias ---
// Las existencias de un libro ya creado solo cambian con un movimiento (siempre con motivo);
// la existencia inicial se captura al crear el libro.
const libroParaMovimiento = ref<Libro | null>(null);
const refMovimientoLibro = ref<InstanceType<typeof ModalMovimientoExistencia> | null>(null);
const guardandoMovimiento = ref(false);
const errorMovimiento = ref<string | null>(null);

function abrirMovimiento(libro: Libro) {
  errorMovimiento.value = null;
  libroParaMovimiento.value = libro;
  abrirModal('modalMovimientoExistenciaLibro');
}

async function onRegistrarMovimiento(datos: DatosMovimientoExistencia) {
  if (!libroParaMovimiento.value) {
    return;
  }
  errorMovimiento.value = null;
  guardandoMovimiento.value = true;

  try {
    await api.patch(`/libros/${libroParaMovimiento.value.id_libro}/movimiento`, {
      tipo_movimiento: datos.tipo_movimiento,
      cantidad: datos.cantidad,
      motivo: datos.motivo,
    });
    refMovimientoLibro.value?.cerrar();
    await cargarLibros();
    refAvisoExito.value?.mostrar('Movimiento de existencias registrado correctamente');
  } catch (err: any) {
    errorMovimiento.value = err.response?.data?.message ?? 'No se pudo registrar el movimiento de existencias';
  } finally {
    guardandoMovimiento.value = false;
  }
}

async function alternarEstadoLibro(libro: Libro) {
  idCambiandoEstado.value = libro.id_libro;
  error.value = '';

  try {
    const activo = libro.estado !== 'activo';
    await api.patch(`/libros/${libro.id_libro}/estado`, { activo });
    await cargarLibros();
  } catch (err) {
    error.value = 'No se pudo cambiar el estado del libro';
  } finally {
    idCambiandoEstado.value = null;
  }
}

// Reactivar un libro no pide confirmación (acción de bajo riesgo); desactivarlo
// sí, mismo criterio que gestionUsuarios.vue.
function solicitarCambioEstadoLibro(libro: Libro) {
  if (libro.estado === 'activo') {
    libroParaDesactivar.value = libro;
    abrirModal('modalConfirmarDesactivarLibro');
    return;
  }
  alternarEstadoLibro(libro);
}

async function confirmarDesactivacionLibro() {
  if (!libroParaDesactivar.value) {
    return;
  }
  confirmandoDesactivacion.value = true;
  await alternarEstadoLibro(libroParaDesactivar.value);
  confirmandoDesactivacion.value = false;
  refConfirmarDesactivacion.value?.cerrar();
}

async function cargarGradosDelLibro(idLibro: number) {
  cargandoGradosDelLibro.value = true;
  errorGradosDelLibro.value = null;

  try {
    const response = await api.get(`/libros/${idLibro}/grados`);
    gradosDelLibro.value = response.data;
  } catch (err) {
    errorGradosDelLibro.value = 'No se pudieron cargar los grados vinculados';
  } finally {
    cargandoGradosDelLibro.value = false;
  }
}

function abrirGradosDeLibro(libro: Libro) {
  errorGradosDelLibro.value = null;
  libroSeleccionadoGrados.value = libro;
  gradosDelLibro.value = [];
  abrirModal('modalGradosDeLibro');
  cargarGradosDelLibro(libro.id_libro);
}

async function onAsignarGrado(datos: DatosAsignarGrado) {
  errorGradosDelLibro.value = null;
  guardandoGradoDelLibro.value = true;

  try {
    await api.put(`/libros/${datos.id_libro}/grados/${datos.id_grado}`);
    await cargarGradosDelLibro(datos.id_libro);
  } catch (err: any) {
    errorGradosDelLibro.value = err.response?.data?.message ?? 'No se pudo vincular el grado';
  } finally {
    guardandoGradoDelLibro.value = false;
  }
}

async function onDesactivarGrado(datos: DatosDesactivarGrado) {
  idDesactivandoGradoDelLibro.value = datos.id_grado;
  errorGradosDelLibro.value = null;

  try {
    await api.patch(`/libros/${datos.id_libro}/grados/${datos.id_grado}/estado`);
    await cargarGradosDelLibro(datos.id_libro);
  } catch (err) {
    errorGradosDelLibro.value = 'No se pudo desvincular el grado';
  } finally {
    idDesactivandoGradoDelLibro.value = null;
  }
}

// --- Historial de precio del libro ---

const libroSeleccionadoHistorial = ref<Libro | null>(null);
const historialPrecio = ref<HistorialPrecio[]>([]);
const cargandoHistorialPrecio = ref(false);
const errorHistorialPrecio = ref<string | null>(null);

async function abrirHistorialPrecio(libro: Libro) {
  libroSeleccionadoHistorial.value = libro;
  historialPrecio.value = [];
  errorHistorialPrecio.value = null;
  cargandoHistorialPrecio.value = true;
  abrirModal('modalHistorialPrecioLibro');

  try {
    const response = await api.get(`/libros/${libro.id_libro}/historial`);
    historialPrecio.value = response.data;
  } catch (err) {
    errorHistorialPrecio.value = 'No se pudo cargar el historial de este libro';
  } finally {
    cargandoHistorialPrecio.value = false;
  }
}
</script>

<template>
  <div class="pagina-libros min-vh-100 bg-light">
    <AvisoExito ref="refAvisoExito" />

    <div class="container-fluid p-4">
      <div class="mb-4">
        <h1 class="fuente-marca fs-4 text-dark mb-1">Gestión de Libros</h1>
        <p class="text-secondary mb-0">Crear, modificar y desactivar los libros del catálogo de librería.</p>
      </div>

      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div v-if="permisosService.puede('libros', 'ver')" class="d-flex flex-wrap gap-2">
          <CampoBusquedaTabla v-model="busqueda" placeholder="Buscar por nombre…" />
          <select v-model="filtroEstado" class="form-select" style="max-width: 180px">
            <option value="">Todos los estados</option>
            <option value="activo">Activos</option>
            <option value="inactivo">Inactivos</option>
          </select>
        </div>
        <div class="d-flex flex-wrap gap-2">
          <button
            v-if="permisosService.puede('libros', 'reporte-inventario')"
            type="button"
            class="btn btn-outline-primary"
            :disabled="generandoReporteInventario"
            @click="generarReporteInventario"
          >
            <span
              v-if="generandoReporteInventario"
              class="spinner-border spinner-border-sm me-1"
              role="status"
              aria-hidden="true"
            ></span>
            <i v-else class="bi bi-file-earmark-pdf me-1"></i>
            {{ generandoReporteInventario ? 'Generando…' : 'Generar Reporte' }}
          </button>
          <button
            v-if="permisosService.puede('libros', 'crear')"
            type="button"
            class="btn btn-primary"
            @click="abrirCreacion"
          >
            <i class="bi bi-plus-lg me-1"></i>Nuevo Libro
          </button>
        </div>
      </div>

      <AvisoError :mensaje="error" variante="pagina" />

      <div v-if="!permisosService.puede('libros', 'ver')" class="alert alert-secondary">
        No tienes permiso para ver el listado de libros.
      </div>

      <template v-else>
      <TarjetasEstadisticas :tarjetas="tarjetasEstadisticas" />

      <TablaListado
        :items="librosFiltrados"
        :cargando="cargando"
        :cantidad-columnas="7"
        nombre-entidad-plural="libros"
        :total-sin-filtrar="libros.length"
        :total-activos="totalActivos"
        :total-inactivos="totalInactivos"
      >
        <template #encabezado>
          <tr>
            <th>Nombre</th>
            <th>Editorial</th>
            <th>Descripción</th>
            <th class="text-end">Precio</th>
            <th class="text-end">Existencias</th>
            <th>Estado</th>
            <th class="text-center">Acciones</th>
          </tr>
        </template>
        <template #fila="{ item: libro }">
          <tr>
            <td class="fw-semibold text-dark text-capitalize">{{ libro.nombre }}</td>
            <td class="text-capitalize">{{ libro.editorial }}</td>
            <td>{{ libro.descripcion || '—' }}</td>
            <td class="text-end">Q{{ Number(libro.monto).toFixed(2) }}</td>
            <td class="text-end">{{ libro.existencias }}</td>
            <td>
              <span
                class="badge rounded-pill"
                :class="libro.estado === 'activo' ? 'bg-success-subtle text-success' : 'bg-danger-subtle text-danger'"
              >
                {{ libro.estado === 'activo' ? 'ACTIVO' : 'INACTIVO' }}
              </span>
            </td>
            <td class="text-center">
              <div class="btn-group" role="group">
                <button
                  v-if="permisosService.puede('libros', 'editar')"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  title="Editar"
                  @click="abrirEdicion(libro)"
                >
                  <i class="bi bi-pencil"></i>
                </button>
                <button
                  v-if="permisosService.puede('libros', 'editar')"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  title="Entrada / salida de existencias"
                  @click="abrirMovimiento(libro)"
                >
                  <i class="bi bi-arrow-left-right"></i>
                </button>
                <button
                  v-if="permisosService.puede('libros', libro.estado === 'activo' ? 'desactivar' : 'activar')"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  :title="libro.estado === 'activo' ? 'Desactivar' : 'Activar'"
                  :disabled="idCambiandoEstado === libro.id_libro"
                  @click="solicitarCambioEstadoLibro(libro)"
                >
                  <i class="bi" :class="libro.estado === 'activo' ? 'bi-slash-circle' : 'bi-check-circle'"></i>
                </button>
                <button
                  v-if="permisosService.puede('libros', 'gestionar-grados')"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  title="Grados asignados"
                  @click="abrirGradosDeLibro(libro)"
                >
                  <i class="bi bi-mortarboard"></i>
                </button>
                <button
                  v-if="permisosService.puede('libros', 'ver')"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  title="Ver historial de precio"
                  @click="abrirHistorialPrecio(libro)"
                >
                  <i class="bi bi-clock-history"></i>
                </button>
              </div>
            </td>
          </tr>
        </template>
      </TablaListado>
      </template>
    </div>

    <CrearLibro
      ref="refCrearLibro"
      :editoriales="editoriales"
      :guardando="guardandoCreacion"
      :error="errorCreacion"
      @guardar="onGuardarLibro"
    />

    <EditarLibro
      ref="refEditarLibro"
      :editoriales="editoriales"
      :libro="libroSeleccionado"
      :guardando="guardandoEdicion"
      :error="errorEdicion"
      @guardar="onEditarLibro"
    />

    <ModalMovimientoExistencia
      id="modalMovimientoExistenciaLibro"
      ref="refMovimientoLibro"
      titulo="Entrada / Salida de Existencias"
      :existencia-actual="libroParaMovimiento?.existencias ?? null"
      :guardando="guardandoMovimiento"
      :error="errorMovimiento"
      @guardar="onRegistrarMovimiento"
    >
      <div class="mb-3">
        <label class="etiqueta-campo form-label">Libro</label>
        <input
          :value="libroParaMovimiento ? capitalizarTexto(libroParaMovimiento.nombre) : ''"
          type="text"
          class="form-control"
          disabled
        />
      </div>
    </ModalMovimientoExistencia>

    <GradosDeLibro
      ref="refGradosDeLibro"
      :libro="libroSeleccionadoGrados"
      :catalogo="gradosDisponibles"
      :vinculados="gradosDelLibro"
      :cargando="cargandoGradosDelLibro"
      :guardando="guardandoGradoDelLibro"
      :id-desactivando="idDesactivandoGradoDelLibro"
      :error="errorGradosDelLibro"
      @asignar="onAsignarGrado"
      @desactivar="onDesactivarGrado"
    />

    <ModalConfirmacion
      id="modalConfirmarDesactivarLibro"
      ref="refConfirmarDesactivacion"
      icono="bi-slash-circle"
      titulo="Desactivar Libro"
      :mensaje="`¿Deseas desactivar el libro &quot;${libroParaDesactivar?.nombre ?? ''}&quot;? Podrás reactivarlo más adelante.`"
      texto-confirmar="Desactivar"
      texto-confirmando="Desactivando…"
      variante="peligro"
      :confirmando="confirmandoDesactivacion"
      @confirmar="confirmarDesactivacionLibro"
    />

    <HistorialPrecioLibro
      :libro="libroSeleccionadoHistorial?.nombre ?? null"
      :historial="historialPrecio"
      :cargando="cargandoHistorialPrecio"
      :error="errorHistorialPrecio"
    />
  </div>
</template>

<style scoped>
/* La paleta institucional (--bs-primary/--bs-dark/etc.) ya no se redeclara
   aquí: vive una sola vez en src/assets/tema.css (:root) y se hereda. */
.pagina-libros {
  font-family: 'Source Sans 3', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  color: #1f2937;
}

.fuente-marca {
  font-family: Merriweather, Georgia, serif;
}

/* Etiquetas de los campos que esta pantalla pasa al slot de ModalMovimientoExistencia. */
.etiqueta-campo {
  font-size: 0.76rem;
  font-weight: 600;
  color: var(--bs-dark);
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.pagina-libros .btn-primary {
  --bs-btn-bg: var(--bs-primary);
  --bs-btn-border-color: var(--bs-primary);
  --bs-btn-hover-bg: var(--bs-dark);
  --bs-btn-hover-border-color: var(--bs-dark);
}

.pagina-libros .btn-outline-secondary {
  --bs-btn-color: var(--bs-dark);
  --bs-btn-hover-bg: var(--bs-dark);
  --bs-btn-hover-border-color: var(--bs-dark);
}

.pagina-libros .form-control:focus,
.pagina-libros .form-select:focus {
  border-color: var(--bs-primary);
  box-shadow: 0 0 0 0.25rem rgba(var(--bs-primary-rgb), 0.15);
}

.pagina-libros thead th {
  background: var(--bs-dark);
  color: #fff;
  font-size: 0.74rem;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  border: none;
}
</style>
