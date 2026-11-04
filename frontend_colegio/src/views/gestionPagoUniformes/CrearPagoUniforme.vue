<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import api from '@/services/api';
import ModalBase from '@/components/modales/ModalBase.vue';
import CampoAutocompletado from '@/components/camposInformacion/CampoAutocompletado.vue';
import CampoFechaConAtraso from '@/components/camposInformacion/CampoFechaConAtraso.vue';
import { crearBuscadorListado } from '@/utils/buscadorListado';
import { textoEncargadoConDpi } from '@/utils/textoOpciones';
import { cerrarModal } from '@/utils/modal';
import { fechaLocalHoy } from '@/utils/fechaLocal';
import type {
  AlumnoDeEncargado,
  DatosNuevoPagoUniforme,
  EncargadoOpcion,
  LineaDetalleFormulario,
  UniformeCatalogo,
} from './tipos';

const props = withDefaults(
  defineProps<{
    encargados: EncargadoOpcion[];
    catalogoUniformes: UniformeCatalogo[];
    guardando?: boolean;
    error?: string | null;
  }>(),
  {
    guardando: false,
    error: null,
  },
);

const emit = defineEmits<{
  guardar: [datos: DatosNuevoPagoUniforme];
}>();

const encargadosRef = computed(() => props.encargados);
const {
  textoBuscado: textoEncargadoBuscado,
  idElegido: idEncargadoElegido,
  opcionesFiltradas: encargadosFiltrados,
  obtenerTexto: obtenerTextoEncargado,
  limpiar: limpiarBusquedaEncargado,
} = crearBuscadorListado(
  encargadosRef,
  (e) => e.id_encargado,
  textoEncargadoConDpi,
);

function seleccionarEncargado(encargado: EncargadoOpcion) {
  textoEncargadoBuscado.value = obtenerTextoEncargado(encargado);
}

const alumnosDelEncargado = ref<AlumnoDeEncargado[]>([]);
const cargandoAlumnos = ref(false);
const fecha = ref(fechaLocalHoy());
const motivoFecha = ref('');
const lineas = ref<LineaDetalleFormulario[]>([{ id_alumno: '', id_uniforme_talla: null, cantidad: 1 }]);
const intentoGuardar = ref(false);

// Al elegir un encargado se cargan sus alumnos y se reinicia la tabla de líneas,
// porque las líneas ya armadas pertenecían a los alumnos del encargado anterior.
watch(idEncargadoElegido, async (id) => {
  alumnosDelEncargado.value = [];
  lineas.value = [{ id_alumno: '', id_uniforme_talla: null, cantidad: 1 }];
  if (!id) return;

  cargandoAlumnos.value = true;
  try {
    const response = await api.get(`/encargados/${id}/alumnos`);
    alumnosDelEncargado.value = response.data;
  } catch {
    alumnosDelEncargado.value = [];
  } finally {
    cargandoAlumnos.value = false;
  }
});

function agregarLinea() {
  lineas.value.push({ id_alumno: '', id_uniforme_talla: null, cantidad: 1 });
}

function quitarLinea(indice: number) {
  lineas.value.splice(indice, 1);
  if (lineas.value.length === 0) {
    lineas.value.push({ id_alumno: '', id_uniforme_talla: null, cantidad: 1 });
  }
}

// Si una línea queda con el mismo alumno+uniforme+talla que otra ya existente, se suman
// las cantidades en la primera y se descarta la línea repetida, en vez de dejar
// dos filas separadas para la misma combinación dentro de un mismo pago.
function alCambiarLinea(indice: number) {
  const linea = lineas.value[indice];
  if (!linea || !linea.id_alumno || !linea.id_uniforme_talla) return;

  const indiceDuplicado = lineas.value.findIndex(
    (l, i) =>
      i !== indice &&
      l.id_alumno === linea.id_alumno &&
      l.id_uniforme_talla === linea.id_uniforme_talla,
  );
  if (indiceDuplicado !== -1) {
    lineas.value[indiceDuplicado]!.cantidad += linea.cantidad;
    lineas.value.splice(indice, 1);
  }
}

function precioUnitario(idUniformeTalla: number | null): number {
  if (!idUniformeTalla) return 0;
  return props.catalogoUniformes.find((u) => u.id_uniforme_talla === idUniformeTalla)?.monto ?? 0;
}

function subtotal(linea: LineaDetalleFormulario): number {
  return precioUnitario(linea.id_uniforme_talla) * (linea.cantidad || 0);
}

// Un uniforme + talla solo se puede vender si la fila, el uniforme y la talla están
// activos y quedan existencias.
function estaDisponible(uniforme: UniformeCatalogo): boolean {
  return (
    uniforme.estado === 'activo' &&
    uniforme.uniforme_estado === 'activo' &&
    uniforme.talla_estado === 'activo' &&
    uniforme.existencias > 0
  );
}

// Existencias que le quedan disponibles a este uniforme+talla para ESTA línea, descontando
// lo que ya reservaron las demás líneas del mismo pago que usan el mismo uniforme+talla.
function existenciasDisponibles(idUniformeTalla: number | null, indiceActual: number): number {
  if (!idUniformeTalla) return 0;
  const uniforme = props.catalogoUniformes.find((u) => u.id_uniforme_talla === idUniformeTalla);
  if (!uniforme) return 0;

  const usadoEnOtrasLineas = lineas.value.reduce(
    (suma, l, i) =>
      i !== indiceActual && l.id_uniforme_talla === idUniformeTalla ? suma + (l.cantidad || 0) : suma,
    0,
  );
  return Math.max(0, uniforme.existencias - usadoEnOtrasLineas);
}

const totalPago = computed(() => lineas.value.reduce((suma, l) => suma + subtotal(l), 0));

const errorValidacion = computed(() => {
  if (!idEncargadoElegido.value) return 'Selecciona un encargado';
  if (fecha.value !== fechaLocalHoy() && !motivoFecha.value.trim()) return 'Indica el motivo de la fecha';
  if (!fecha.value) return 'La fecha es requerida';

  const lineasValidas = lineas.value.filter((l) => l.id_alumno && l.id_uniforme_talla && l.cantidad > 0);
  if (lineasValidas.length === 0)
    return 'Agrega al menos una línea con alumno, uniforme y cantidad';

  const cantidadPorUniformeTalla = new Map<number, number>();
  for (const linea of lineasValidas) {
    const idUniformeTalla = linea.id_uniforme_talla as number;
    cantidadPorUniformeTalla.set(
      idUniformeTalla,
      (cantidadPorUniformeTalla.get(idUniformeTalla) ?? 0) + linea.cantidad,
    );
  }
  for (const [idUniformeTalla, cantidad] of cantidadPorUniformeTalla) {
    const uniforme = props.catalogoUniformes.find((u) => u.id_uniforme_talla === idUniformeTalla);
    if (uniforme && cantidad > uniforme.existencias) {
      return `No hay existencias suficientes de "${uniforme.uniforme}" talla ${uniforme.talla}`;
    }
  }
  return null;
});

const mensajeError = computed(
  () => props.error ?? (intentoGuardar.value ? errorValidacion.value : null),
);

function guardar() {
  intentoGuardar.value = true;
  if (errorValidacion.value) return;

  const detalle = lineas.value
    .filter((l) => l.id_alumno && l.id_uniforme_talla && l.cantidad > 0)
    .map((l) => ({
      id_uniforme_talla: l.id_uniforme_talla as number,
      id_alumno: l.id_alumno,
      cantidad: l.cantidad,
    }));

  emit('guardar', {
    id_encargado: idEncargadoElegido.value as number,
    fecha: fecha.value,
    // Solo se manda cuando la fecha no es hoy; con la fecha de hoy no hace falta.
    motivo_bitacora: fecha.value !== fechaLocalHoy() ? motivoFecha.value.trim() : '',
    detalle,
  });
}

function cerrar() {
  cerrarModal('modalCrearPagoUniforme');
}

// Limpia el formulario cada vez que se abre el modal, para que no arrastre datos
// del pago registrado en la apertura anterior.
function limpiarFormulario() {
  limpiarBusquedaEncargado();
  alumnosDelEncargado.value = [];
  fecha.value = fechaLocalHoy();
  motivoFecha.value = '';
  lineas.value = [{ id_alumno: '', id_uniforme_talla: null, cantidad: 1 }];
  intentoGuardar.value = false;
}

let elementoModal: HTMLElement | null = null;
onMounted(() => {
  elementoModal = document.getElementById('modalCrearPagoUniforme');
  elementoModal?.addEventListener('show.bs.modal', limpiarFormulario);
});
onUnmounted(() => {
  elementoModal?.removeEventListener('show.bs.modal', limpiarFormulario);
});

defineExpose({ cerrar });
</script>

<template>
  <ModalBase
    id="modalCrearPagoUniforme"
    icono="bi-bag"
    titulo="Registrar Pago de Uniformes"
    tamano="grande"
    texto-guardar="Registrar Pago"
    texto-guardando="Registrando…"
    :error="mensajeError"
    :guardando="guardando"
    @guardar="guardar"
  >
    <div class="row">
      <div class="col-12 col-md-7 mb-3">
        <label class="etiqueta-campo form-label"
          >Encargado <span class="text-danger">*</span></label
        >
        <CampoAutocompletado
          v-model="textoEncargadoBuscado"
          :opciones="encargadosFiltrados"
          :obtener-texto="obtenerTextoEncargado"
          placeholder="Escribe para buscar un encargado…"
          ancho-maximo="100%"
          @seleccionar="seleccionarEncargado"
        />
      </div>
      <div class="col-12 col-md-5">
        <CampoFechaConAtraso v-model:fecha="fecha" v-model:motivo="motivoFecha" />
      </div>
    </div>

    <div v-if="idEncargadoElegido">
      <div class="d-flex justify-content-between align-items-center mb-2">
        <label class="etiqueta-campo form-label mb-0">Uniformes a pagar</label>
        <button type="button" class="btn btn-sm btn-outline-primary" @click="agregarLinea">
          <i class="bi bi-plus-lg me-1"></i>Agregar línea
        </button>
      </div>

      <div v-if="cargandoAlumnos" class="text-secondary small py-2">
        Cargando alumnos del encargado…
      </div>
      <div v-else-if="alumnosDelEncargado.length === 0" class="text-secondary small py-2">
        Este encargado no tiene alumnos asociados.
      </div>
      <div v-else class="table-responsive">
        <table class="table table-sm align-middle mb-2">
          <thead>
            <tr>
              <th>Alumno</th>
              <th>Uniforme y talla</th>
              <th style="width: 110px">Cantidad</th>
              <th class="text-end">Subtotal</th>
              <th style="width: 40px"></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(linea, indice) in lineas" :key="indice">
              <td>
                <select
                  v-model="linea.id_alumno"
                  class="form-select form-select-sm"
                  @change="alCambiarLinea(indice)"
                >
                  <option value="" disabled>Selecciona…</option>
                  <option
                    v-for="alumno in alumnosDelEncargado"
                    :key="alumno.id_alumno"
                    :value="alumno.id_alumno"
                  >
                    {{ alumno.nombre }} {{ alumno.apellido }}
                  </option>
                </select>
              </td>
              <td>
                <select
                  v-model.number="linea.id_uniforme_talla"
                  class="form-select form-select-sm"
                  @change="alCambiarLinea(indice)"
                >
                  <option :value="null" disabled>Selecciona…</option>
                  <option
                    v-for="uniforme in catalogoUniformes"
                    :key="uniforme.id_uniforme_talla"
                    :value="uniforme.id_uniforme_talla"
                    :disabled="!estaDisponible(uniforme)"
                  >
                    {{ uniforme.uniforme }} · Talla {{ uniforme.talla }} (Q{{ Number(uniforme.monto).toFixed(2) }} ·
                    {{ uniforme.existencias }} disp.)
                  </option>
                </select>
              </td>
              <td>
                <!-- Campos señuelo para engañar al autocompletado del navegador -->
                <input
                  type="text"
                  name="falsausernameremembered"
                  style="
                    width: 0;
                    height: 0;
                    position: absolute;
                    opacity: 0;
                    overflow: hidden;
                    z-index: -1;
                  "
                  tabindex="-1"
                />
                <input
                  type="password"
                  name="falsapasswordremembered"
                  style="
                    width: 0;
                    height: 0;
                    position: absolute;
                    opacity: 0;
                    overflow: hidden;
                    z-index: -1;
                  "
                  tabindex="-1"
                />
                <input
                  :id="`cantidad-linea-${indice}`"
                  :name="`cantidad-linea-${indice}`"
                  v-model.number="linea.cantidad"
                  type="number"
                  inputmode="numeric"
                  min="1"
                  :max="existenciasDisponibles(linea.id_uniforme_talla, indice) || undefined"
                  class="form-control form-control-sm"
                  autocomplete="off"
                  autocorrect="off"
                  autocapitalize="off"
                  spellcheck="false"
                  data-form-type="other"
                  data-lpignore="true"
                  data-1p-ignore
                />
              </td>
              <td class="text-end">Q{{ subtotal(linea).toFixed(2) }}</td>
              <td class="text-center">
                <button
                  type="button"
                  class="btn btn-sm btn-outline-danger"
                  title="Quitar línea"
                  :disabled="lineas.length === 1"
                  @click="quitarLinea(indice)"
                >
                  <i class="bi bi-trash"></i>
                </button>
              </td>
            </tr>
          </tbody>
          <tfoot>
            <tr>
              <td colspan="3" class="text-end fw-semibold">Total</td>
              <td class="text-end fw-semibold">Q{{ totalPago.toFixed(2) }}</td>
              <td></td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  </ModalBase>
</template>

<style scoped>
.etiqueta-campo {
  font-size: 0.76rem;
  font-weight: 600;
  color: var(--bs-dark);
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.form-control:focus,
.form-select:focus {
  border-color: var(--bs-primary);
  box-shadow: 0 0 0 0.25rem rgba(var(--bs-primary-rgb), 0.15);
}
</style>
