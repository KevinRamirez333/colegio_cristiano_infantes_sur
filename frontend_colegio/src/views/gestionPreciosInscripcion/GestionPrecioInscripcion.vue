<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import api from '@/services/api';
import permisosService from '@/services/permisos.service';
import AvisoExito from '@/components/alertas/AvisoExito.vue';
import AvisoError from '@/components/alertas/AvisoError.vue';
import TarjetasEstadisticas from '@/components/tarjetas/TarjetasEstadisticas.vue';
import TablaListado from '@/components/tablas/TablaListado.vue';
import CampoBusquedaTabla from '@/components/tablas/CampoBusquedaTabla.vue';
import ModalConfirmacion from '@/components/modales/ModalConfirmacion.vue';
import CrearPrecioInscripcion from './CrearPrecioInscripcion.vue';
import EditarPrecioInscripcion from './EditarPrecioInscripcion.vue';
import HistorialPrecioInscripcion from './HistorialPrecioInscripcion.vue';
import CrearDescuentoInscripcion from './CrearDescuentoInscripcion.vue';
import EditarDescuentoInscripcion from './EditarDescuentoInscripcion.vue';
import HistorialDescuentoInscripcion from './HistorialDescuentoInscripcion.vue';
import type {
  CicloOpcion,
  DatosEdicionDescuentoInscripcion,
  DatosEdicionPrecioInscripcion,
  DatosNuevoDescuentoInscripcion,
  DatosNuevoPrecioInscripcion,
  DescuentoInscripcion,
  GradoConNivel,
  HistorialDescuentoInscripcion as HistorialDescuento,
  HistorialPrecioInscripcion as HistorialPrecio,
  PrecioInscripcionPorGrado,
} from './tipos';
import { abrirModal } from '@/utils/modal';
import { formatearFecha } from '@/utils/formatearFecha';
import { fechaHoraLocalAhora } from '@/utils/fechaLocal';
import { capitalizarTexto } from '@/utils/capitalizarTexto';
import { etiquetaGrado } from '@/utils/ordenGrados';

const MODULO = 'Precios-Inscripcion';

const refAvisoExito = ref<InstanceType<typeof AvisoExito> | null>(null);

// Solo puede haber un ciclo activo a la vez, y los precios/descuentos siempre
// se configuran para ese ciclo: no tiene caso ofrecerlo como selector, se
// muestra fijo (ver feedback del 2026-09-28).
const cicloActivo = ref<CicloOpcion | null>(null);
const idCicloElegido = computed(() => cicloActivo.value?.id_ciclo ?? null);
const errorCiclos = ref('');

async function cargarCiclos() {
  errorCiclos.value = '';
  try {
    const response = await api.get('/ciclo-escolar');
    cicloActivo.value = response.data.find((c: CicloOpcion) => c.estado === 'activo') ?? null;
  } catch {
    errorCiclos.value = 'No se pudieron cargar los ciclos escolares';
  }
}

// Catálogo de grados con su nivel: no cambia según el ciclo elegido, se carga una
// sola vez. Se usa para "aplicar a todo el nivel" en el modal de creación, ya que
// GET /precios-inscripcion no expone id_nivel.
const gradosConNivel = ref<GradoConNivel[]>([]);
async function cargarGrados() {
  try {
    const response = await api.get('/grados');
    gradosConNivel.value = response.data.filter((g: GradoConNivel) => g.estado === 'activo');
  } catch {
    gradosConNivel.value = [];
  }
}

const niveles = computed(() => {
  const vistos = new Map<number, string>();
  for (const grado of gradosConNivel.value) {
    if (!vistos.has(grado.id_nivel)) vistos.set(grado.id_nivel, grado.nivel);
  }
  return Array.from(vistos, ([id_nivel, nombre]) => ({ id_nivel, nombre }));
});

const precios = ref<PrecioInscripcionPorGrado[]>([]);
const cargando = ref(false);
const error = ref('');

async function cargarPrecios() {
  if (!idCicloElegido.value) {
    precios.value = [];
    return;
  }
  cargando.value = true;
  error.value = '';
  try {
    const response = await api.get('/precios-inscripcion', { params: { id_ciclo: idCicloElegido.value } });
    precios.value = response.data;
  } catch {
    error.value = 'No se pudieron cargar los precios de inscripción';
  } finally {
    cargando.value = false;
  }
}

const descuento = ref<DescuentoInscripcion | null>(null);
const errorDescuento = ref('');

async function cargarDescuento() {
  if (!idCicloElegido.value) {
    descuento.value = null;
    return;
  }
  errorDescuento.value = '';
  try {
    const response = await api.get('/descuento-inscripcion', { params: { id_ciclo: idCicloElegido.value } });
    descuento.value = response.data;
  } catch {
    errorDescuento.value = 'No se pudo cargar el descuento por pronto pago';
  }
}

watch(idCicloElegido, () => {
  cargarPrecios();
  cargarDescuento();
});

onMounted(async () => {
  await cargarCiclos();
  await Promise.all([cargarGrados(), cargarPrecios(), cargarDescuento()]);
});

const busqueda = ref('');

const preciosFiltrados = computed(() =>
  precios.value.filter((p) => p.grado.toLowerCase().includes(busqueda.value.toLowerCase())),
);

const totalConfigurados = computed(() => precios.value.filter((p) => p.monto !== null).length);
const totalPendientes = computed(() => precios.value.filter((p) => p.monto === null).length);

const tarjetasEstadisticas = computed(() => [
  { etiqueta: 'Precios Configurados', valor: totalConfigurados.value, icono: 'bi-check-circle', clase: 'bg-success-subtle text-success' },
  { etiqueta: 'Precios Pendientes', valor: totalPendientes.value, icono: 'bi-exclamation-circle', clase: 'bg-danger-subtle text-danger' },
  { etiqueta: 'Total de Grados', valor: precios.value.length, icono: 'bi-cash-coin', clase: 'bg-warning-subtle text-warning-emphasis' },
]);

function nivelDeGrado(idGrado: number): string {
  const nivel = gradosConNivel.value.find((g) => g.id_grado === idGrado)?.nivel;
  return nivel ? capitalizarTexto(nivel) : '—';
}

// Igual que etiquetaGradoPrecio en EditarPrecioInscripcion.vue: el grado + su nivel
// ("Tercero - Primaria"), buscando el nivel en el catálogo porque PrecioInscripcionPorGrado
// no lo trae. Si por alguna razón no se encuentra el grado, se cae al nombre solo.
function etiquetaGradoDePrecio(precio: PrecioInscripcionPorGrado): string {
  const grado = gradosConNivel.value.find((g) => g.id_grado === precio.id_grado);
  return grado ? etiquetaGrado({ ...grado, grado: grado.nombre }) : precio.grado;
}

const refCrearPrecio = ref<InstanceType<typeof CrearPrecioInscripcion> | null>(null);
const guardandoCreacion = ref(false);
const errorCreacion = ref<string | null>(null);

function abrirCreacion() {
  errorCreacion.value = null;
  abrirModal('modalCrearPrecioInscripcion');
}

async function onGuardarPrecioNuevo(datos: DatosNuevoPrecioInscripcion) {
  if (!idCicloElegido.value) return;
  errorCreacion.value = null;
  guardandoCreacion.value = true;

  try {
    // Una sola llamada para uno o varios grados: el backend compara cada uno contra su
    // precio actual y clasifica (sin precio / mismo precio / precio distinto) antes de
    // escribir nada, así que solo pide motivo y deja historial de los grados que de
    // verdad cambian de monto (ver guardarPrecios() en el repositorio).
    await api.put('/precios-inscripcion', {
      id_grados: datos.idGrados,
      id_ciclo: idCicloElegido.value,
      monto: datos.monto,
      motivo: datos.motivo ?? null,
      fecha_modificacion: fechaHoraLocalAhora(),
    });
    refCrearPrecio.value?.cerrar();
    await cargarPrecios();
    refAvisoExito.value?.mostrar('Precio de inscripción guardado correctamente');
  } catch (err: any) {
    errorCreacion.value = err.response?.data?.message ?? 'No se pudo guardar el precio';
  } finally {
    guardandoCreacion.value = false;
  }
}

const precioSeleccionado = ref<PrecioInscripcionPorGrado | null>(null);
const refEditarPrecio = ref<InstanceType<typeof EditarPrecioInscripcion> | null>(null);
const guardandoEdicion = ref(false);
const errorEdicion = ref<string | null>(null);

function abrirEdicion(precio: PrecioInscripcionPorGrado) {
  // Un grado sin precio configurado no tiene nada que editar (el botón ya se oculta
  // para ese caso; esto es solo una segunda barrera, igual que alternarEstadoPrecio).
  if (precio.monto === null) return;
  errorEdicion.value = null;
  precioSeleccionado.value = precio;
  abrirModal('modalEditarPrecioInscripcion');
}

async function onGuardarEdicion(datos: DatosEdicionPrecioInscripcion) {
  if (!idCicloElegido.value) return;
  errorEdicion.value = null;
  guardandoEdicion.value = true;

  try {
    await api.put('/precios-inscripcion', {
      id_grados: [datos.id_grado],
      id_ciclo: idCicloElegido.value,
      monto: datos.monto,
      motivo: datos.motivo ?? null,
      fecha_modificacion: fechaHoraLocalAhora(),
    });
    refEditarPrecio.value?.cerrar();
    await cargarPrecios();
    refAvisoExito.value?.mostrar('Precio de inscripción actualizado correctamente');
  } catch (err: any) {
    errorEdicion.value = err.response?.data?.message ?? 'No se pudo actualizar el precio';
  } finally {
    guardandoEdicion.value = false;
  }
}

const idCambiandoEstado = ref<number | null>(null);
const precioParaDesactivar = ref<PrecioInscripcionPorGrado | null>(null);
const refConfirmarDesactivacion = ref<InstanceType<typeof ModalConfirmacion> | null>(null);
const confirmandoDesactivacion = ref(false);

async function alternarEstadoPrecio(precio: PrecioInscripcionPorGrado) {
  if (precio.id_precio_inscripcion === null) return;
  idCambiandoEstado.value = precio.id_precio_inscripcion;
  error.value = '';

  try {
    const activo = precio.estado !== 'activo';
    await api.patch(`/precios-inscripcion/${precio.id_precio_inscripcion}/estado`, { activo });
    await cargarPrecios();
  } catch (err: any) {
    error.value = err.response?.data?.message ?? 'No se pudo cambiar el estado del precio';
  } finally {
    idCambiandoEstado.value = null;
  }
}

// Reactivar un precio no pide confirmación (acción de bajo riesgo, solo vuelve a
// ofrecer el grado para pagos); desactivarlo sí, porque bloquea nuevos pagos de
// inscripción para ese grado.
function solicitarCambioEstadoPrecio(precio: PrecioInscripcionPorGrado) {
  if (precio.estado === 'activo') {
    precioParaDesactivar.value = precio;
    abrirModal('modalConfirmarDesactivacionPrecio');
    return;
  }
  alternarEstadoPrecio(precio);
}

async function confirmarDesactivacionPrecio() {
  if (!precioParaDesactivar.value) return;
  confirmandoDesactivacion.value = true;
  await alternarEstadoPrecio(precioParaDesactivar.value);
  confirmandoDesactivacion.value = false;
  refConfirmarDesactivacion.value?.cerrar();
}

// --- Historial de un precio (por grado) ---
const historialPrecio = ref<HistorialPrecio[]>([]);
const gradoHistorialPrecio = ref<string | null>(null);
const cargandoHistorialPrecio = ref(false);
const errorHistorialPrecio = ref<string | null>(null);

async function abrirHistorialPrecio(precio: PrecioInscripcionPorGrado) {
  if (precio.id_precio_inscripcion === null) return;
  gradoHistorialPrecio.value = etiquetaGradoDePrecio(precio);
  historialPrecio.value = [];
  errorHistorialPrecio.value = null;
  cargandoHistorialPrecio.value = true;
  abrirModal('modalHistorialPrecioInscripcion');

  try {
    const response = await api.get(`/precios-inscripcion/${precio.id_precio_inscripcion}/historial`);
    historialPrecio.value = response.data;
  } catch (err) {
    errorHistorialPrecio.value = 'No se pudo cargar el historial de este precio';
  } finally {
    cargandoHistorialPrecio.value = false;
  }
}

// --- Crear / Editar / Historial del descuento por pronto pago ---
const refCrearDescuento = ref<InstanceType<typeof CrearDescuentoInscripcion> | null>(null);
const guardandoCrearDescuento = ref(false);
const errorCrearDescuento = ref<string | null>(null);

function abrirCrearDescuento() {
  errorCrearDescuento.value = null;
  abrirModal('modalCrearDescuentoInscripcion');
}

async function onGuardarDescuentoNuevo(datos: DatosNuevoDescuentoInscripcion) {
  if (!idCicloElegido.value) return;
  errorCrearDescuento.value = null;
  guardandoCrearDescuento.value = true;

  try {
    await api.put('/descuento-inscripcion', {
      id_ciclo: idCicloElegido.value,
      fecha_limite: datos.fecha_limite,
      monto_descuento: datos.monto_descuento,
      motivo: null,
      fecha_modificacion: fechaHoraLocalAhora(),
    });
    refCrearDescuento.value?.cerrar();
    await cargarDescuento();
    refAvisoExito.value?.mostrar('Descuento por pronto pago creado correctamente');
  } catch (err: any) {
    errorCrearDescuento.value = err.response?.data?.message ?? 'No se pudo crear el descuento';
  } finally {
    guardandoCrearDescuento.value = false;
  }
}

const refEditarDescuento = ref<InstanceType<typeof EditarDescuentoInscripcion> | null>(null);
const guardandoEditarDescuento = ref(false);
const errorEditarDescuento = ref<string | null>(null);

function abrirEditarDescuento() {
  errorEditarDescuento.value = null;
  abrirModal('modalEditarDescuentoInscripcion');
}

async function onGuardarDescuentoEdicion(datos: DatosEdicionDescuentoInscripcion) {
  if (!idCicloElegido.value) return;
  errorEditarDescuento.value = null;
  guardandoEditarDescuento.value = true;

  try {
    await api.put('/descuento-inscripcion', {
      id_ciclo: idCicloElegido.value,
      fecha_limite: datos.fecha_limite,
      monto_descuento: datos.monto_descuento,
      motivo: datos.motivo,
      fecha_modificacion: fechaHoraLocalAhora(),
    });
    refEditarDescuento.value?.cerrar();
    await cargarDescuento();
    refAvisoExito.value?.mostrar('Descuento por pronto pago actualizado correctamente');
  } catch (err: any) {
    errorEditarDescuento.value = err.response?.data?.message ?? 'No se pudo actualizar el descuento';
  } finally {
    guardandoEditarDescuento.value = false;
  }
}

const historialDescuento = ref<HistorialDescuento[]>([]);
const cargandoHistorialDescuento = ref(false);
const errorHistorialDescuento = ref<string | null>(null);

async function abrirHistorialDescuento() {
  if (!idCicloElegido.value) return;
  historialDescuento.value = [];
  errorHistorialDescuento.value = null;
  cargandoHistorialDescuento.value = true;
  abrirModal('modalHistorialDescuentoInscripcion');

  try {
    const response = await api.get('/descuento-inscripcion/historial', { params: { id_ciclo: idCicloElegido.value } });
    historialDescuento.value = response.data;
  } catch (err) {
    errorHistorialDescuento.value = 'No se pudo cargar el historial del descuento';
  } finally {
    cargandoHistorialDescuento.value = false;
  }
}
</script>

<template>
  <div class="pagina-precios-inscripcion min-vh-100 bg-light">
    <AvisoExito ref="refAvisoExito" />

    <div class="container-fluid p-4">
      <div class="mb-4">
        <h1 class="fuente-marca fs-4 text-dark mb-1">Precios de Inscripción</h1>
        <p class="text-secondary mb-0">Configurar el monto de inscripción por grado y el descuento por pronto pago, para cada ciclo escolar.</p>
      </div>

      <div v-if="!permisosService.puede(MODULO, 'ver')" class="alert alert-secondary">
        No tienes permiso para ver los precios de inscripción.
      </div>

      <template v-else>
        <AvisoError :mensaje="errorCiclos" variante="pagina" />
        <AvisoError :mensaje="error" variante="pagina" />

        <div class="d-flex flex-wrap justify-content-between align-items-end gap-2 mb-3">
          <div class="d-flex flex-wrap gap-2 align-items-end">
            <div style="min-width: 260px">
              <label class="etiqueta-campo form-label">Ciclo Escolar</label>
              <input type="text" class="form-control" :value="cicloActivo?.anio ?? ''" disabled />
            </div>
            <CampoBusquedaTabla v-model="busqueda" placeholder="Buscar por grado…" />
          </div>
          <button
            v-if="permisosService.puede(MODULO, 'editar')"
            type="button"
            class="btn btn-primary"
            @click="abrirCreacion"
          >
            <i class="bi bi-plus-lg me-1"></i>Nuevo Precio de Inscripción
          </button>
        </div>

        <!-- BLOQUE 2: Descuento por pronto pago -->
        <div class="card shadow-sm mb-4">
          <div class="card-body d-flex flex-wrap justify-content-between align-items-center gap-2">
            <div>
              <div class="fw-semibold text-dark">Descuento por pronto pago</div>
              <AvisoError :mensaje="errorDescuento" variante="modal" />
              <div v-if="descuento?.existe && descuento.fecha_limite" class="text-secondary small">
                Q{{ Number(descuento.monto_descuento).toFixed(2) }} de descuento si el pago se registra hasta el
                {{ formatearFecha(descuento.fecha_limite) }}
              </div>
              <div v-else class="text-secondary small">Sin descuento configurado para este ciclo</div>
            </div>
            <div class="d-flex gap-2">
              <button
                v-if="!descuento?.existe && permisosService.puede(MODULO, 'editar')"
                type="button"
                class="btn btn-outline-primary btn-sm"
                @click="abrirCrearDescuento"
              >
                <i class="bi bi-percent me-1"></i>Crear descuento
              </button>
              <template v-else-if="descuento?.existe">
                <button
                  v-if="permisosService.puede(MODULO, 'editar')"
                  type="button"
                  class="btn btn-outline-primary btn-sm"
                  @click="abrirEditarDescuento"
                >
                  <i class="bi bi-pencil-square me-1"></i>Editar descuento
                </button>
                <button
                  v-if="permisosService.puede(MODULO, 'ver')"
                  type="button"
                  class="btn btn-outline-secondary btn-sm"
                  @click="abrirHistorialDescuento"
                >
                  <i class="bi bi-clock-history me-1"></i>Ver historial
                </button>
              </template>
            </div>
          </div>
        </div>

        <!-- BLOQUE 1: Precios de inscripción por grado -->
        <TarjetasEstadisticas :tarjetas="tarjetasEstadisticas" />

        <TablaListado
          :items="preciosFiltrados"
          :cargando="cargando"
          :cantidad-columnas="5"
          nombre-entidad-plural="grados"
          :total-sin-filtrar="precios.length"
          :total-activos="totalConfigurados"
          :total-inactivos="totalPendientes"
          etiqueta-activos="Configurados"
          etiqueta-inactivos="Pendientes"
        >
          <template #encabezado>
            <tr>
              <th>Grado</th>
              <th>Nivel</th>
              <th class="text-end">Monto</th>
              <th>Estado</th>
              <th class="text-center">Acciones</th>
            </tr>
          </template>
          <template #fila="{ item: precio }">
            <tr>
              <td class="fw-semibold text-dark">{{ capitalizarTexto(precio.grado) }}</td>
              <td>{{ nivelDeGrado(precio.id_grado) }}</td>
              <td class="text-end">
                <span v-if="precio.monto !== null">Q{{ Number(precio.monto).toFixed(2) }}</span>
                <span v-else class="text-secondary">Sin configurar</span>
              </td>
              <td>
                <span v-if="precio.estado === null" class="badge rounded-pill bg-secondary-subtle text-secondary">
                  SIN CONFIGURAR
                </span>
                <span
                  v-else
                  class="badge rounded-pill"
                  :class="precio.estado === 'activo' ? 'bg-success-subtle text-success' : 'bg-danger-subtle text-danger'"
                >
                  {{ precio.estado === 'activo' ? 'ACTIVO' : 'INACTIVO' }}
                </span>
              </td>
              <td class="text-center">
                <div class="btn-group" role="group">
                  <button
                    v-if="precio.monto !== null && permisosService.puede(MODULO, 'editar')"
                    type="button"
                    class="btn btn-sm btn-outline-secondary"
                    title="Editar precio"
                    @click="abrirEdicion(precio)"
                  >
                    <i class="bi bi-pencil-square"></i>
                  </button>
                  <button
                    v-if="
                      precio.id_precio_inscripcion !== null &&
                      permisosService.puede(MODULO, precio.estado === 'activo' ? 'desactivar' : 'activar')
                    "
                    type="button"
                    class="btn btn-sm btn-outline-secondary"
                    :title="precio.estado === 'activo' ? 'Desactivar' : 'Activar'"
                    :disabled="idCambiandoEstado === precio.id_precio_inscripcion"
                    @click="solicitarCambioEstadoPrecio(precio)"
                  >
                    <i class="bi" :class="precio.estado === 'activo' ? 'bi-slash-circle' : 'bi-check-circle'"></i>
                  </button>
                  <button
                    v-if="precio.id_precio_inscripcion !== null && permisosService.puede(MODULO, 'ver')"
                    type="button"
                    class="btn btn-sm btn-outline-secondary"
                    title="Ver historial"
                    @click="abrirHistorialPrecio(precio)"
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

    <CrearPrecioInscripcion
      ref="refCrearPrecio"
      :grados="gradosConNivel"
      :niveles="niveles"
      :precios="precios"
      :guardando="guardandoCreacion"
      :error="errorCreacion"
      @guardar="onGuardarPrecioNuevo"
    />

    <EditarPrecioInscripcion
      ref="refEditarPrecio"
      :precio="precioSeleccionado"
      :grados="gradosConNivel"
      :guardando="guardandoEdicion"
      :error="errorEdicion"
      @guardar="onGuardarEdicion"
    />

    <HistorialPrecioInscripcion
      :grado="gradoHistorialPrecio"
      :historial="historialPrecio"
      :cargando="cargandoHistorialPrecio"
      :error="errorHistorialPrecio"
    />

    <CrearDescuentoInscripcion
      ref="refCrearDescuento"
      :guardando="guardandoCrearDescuento"
      :error="errorCrearDescuento"
      @guardar="onGuardarDescuentoNuevo"
    />

    <EditarDescuentoInscripcion
      ref="refEditarDescuento"
      :descuento="descuento"
      :guardando="guardandoEditarDescuento"
      :error="errorEditarDescuento"
      @guardar="onGuardarDescuentoEdicion"
    />

    <HistorialDescuentoInscripcion
      :historial="historialDescuento"
      :cargando="cargandoHistorialDescuento"
      :error="errorHistorialDescuento"
    />

    <ModalConfirmacion
      id="modalConfirmarDesactivacionPrecio"
      ref="refConfirmarDesactivacion"
      icono="bi-slash-circle"
      titulo="Desactivar Precio de Inscripción"
      :mensaje="`¿Deseas desactivar el precio de &quot;${precioParaDesactivar?.grado ?? ''}&quot;? Ese grado dejará de estar disponible para nuevos pagos de inscripción hasta que lo reactives.`"
      texto-confirmar="Desactivar"
      texto-confirmando="Desactivando…"
      variante="peligro"
      :confirmando="confirmandoDesactivacion"
      @confirmar="confirmarDesactivacionPrecio"
    />
  </div>
</template>

<style scoped>
.pagina-precios-inscripcion {
  font-family: 'Source Sans 3', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  color: #1f2937;
}

.fuente-marca {
  font-family: Merriweather, Georgia, serif;
}

.etiqueta-campo {
  font-size: 0.76rem;
  font-weight: 600;
  color: var(--bs-dark);
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.pagina-precios-inscripcion .btn-primary {
  --bs-btn-bg: var(--bs-primary);
  --bs-btn-border-color: var(--bs-primary);
  --bs-btn-hover-bg: var(--bs-dark);
  --bs-btn-hover-border-color: var(--bs-dark);
}

.pagina-precios-inscripcion .btn-outline-secondary {
  --bs-btn-color: var(--bs-dark);
  --bs-btn-hover-bg: var(--bs-dark);
  --bs-btn-hover-border-color: var(--bs-dark);
}

.pagina-precios-inscripcion .form-control:focus,
.pagina-precios-inscripcion .form-select:focus {
  border-color: var(--bs-primary);
  box-shadow: 0 0 0 0.25rem rgba(var(--bs-primary-rgb), 0.15);
}

.pagina-precios-inscripcion thead th {
  background: var(--bs-dark);
  color: #fff;
  font-size: 0.74rem;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  border: none;
}
</style>
