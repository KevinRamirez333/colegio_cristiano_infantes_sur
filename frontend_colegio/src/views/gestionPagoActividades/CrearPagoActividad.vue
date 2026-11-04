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
  ActividadCatalogo,
  AlumnoDeEncargado,
  DatosNuevoPagoActividad,
  EncargadoOpcion,
  LineaDetalleFormulario,
} from './tipos';

const props = withDefaults(
  defineProps<{
    encargados: EncargadoOpcion[];
    catalogoActividades: ActividadCatalogo[];
    guardando?: boolean;
    error?: string | null;
  }>(),
  {
    guardando: false,
    error: null,
  },
);

const emit = defineEmits<{
  guardar: [datos: DatosNuevoPagoActividad];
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
const lineas = ref<LineaDetalleFormulario[]>([{ id_alumno: '', id_actividad: null }]);
const intentoGuardar = ref(false);

// Al elegir un encargado se cargan sus alumnos y se reinicia la tabla de líneas,
// porque las líneas ya armadas pertenecían a los alumnos del encargado anterior.
watch(idEncargadoElegido, async (id) => {
  alumnosDelEncargado.value = [];
  lineas.value = [{ id_alumno: '', id_actividad: null }];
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
  lineas.value.push({ id_alumno: '', id_actividad: null });
}

function quitarLinea(indice: number) {
  lineas.value.splice(indice, 1);
  if (lineas.value.length === 0) {
    lineas.value.push({ id_alumno: '', id_actividad: null });
  }
}

function precioUnitario(idActividad: number | null): number {
  if (!idActividad) return 0;
  const monto = props.catalogoActividades.find((a) => a.id_actividad === idActividad)?.monto;
  return Number(monto ?? 0);
}

function subtotal(linea: LineaDetalleFormulario): number {
  return precioUnitario(linea.id_actividad);
}

// Una actividad ya elegida para un alumno en otra línea no puede volver a
// ofrecerse para ese mismo alumno: no hay cantidad que fusionar, así que la
// única forma de evitar el duplicado es no dejarlo seleccionar de nuevo.
function actividadYaUsadaPorAlumno(idActividad: number, idAlumno: string, indiceActual: number): boolean {
  if (!idAlumno) return false;
  return lineas.value.some(
    (l, i) => i !== indiceActual && l.id_alumno === idAlumno && l.id_actividad === idActividad,
  );
}

const totalPago = computed(() => lineas.value.reduce((suma, l) => suma + subtotal(l), 0));

const errorValidacion = computed(() => {
  if (!idEncargadoElegido.value) return 'Selecciona un encargado';
  if (fecha.value !== fechaLocalHoy() && !motivoFecha.value.trim()) return 'Indica el motivo de la fecha';
  if (!fecha.value) return 'La fecha es requerida';

  const lineasValidas = lineas.value.filter((l) => l.id_alumno && l.id_actividad);
  if (lineasValidas.length === 0) return 'Agrega al menos una línea con alumno y actividad';

  const combinacionesVistas = new Set<string>();
  for (const linea of lineasValidas) {
    const clave = `${linea.id_alumno}-${linea.id_actividad}`;
    if (combinacionesVistas.has(clave)) {
      return 'Ese alumno ya tiene esta actividad agregada en el pago';
    }
    combinacionesVistas.add(clave);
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
    .filter((l) => l.id_alumno && l.id_actividad)
    .map((l) => ({
      id_actividad: l.id_actividad as number,
      id_alumno: l.id_alumno,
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
  cerrarModal('modalCrearPagoActividad');
}

// Limpia el formulario cada vez que se abre el modal, para que no arrastre datos
// del pago registrado en la apertura anterior.
function limpiarFormulario() {
  limpiarBusquedaEncargado();
  alumnosDelEncargado.value = [];
  fecha.value = fechaLocalHoy();
  motivoFecha.value = '';
  lineas.value = [{ id_alumno: '', id_actividad: null }];
  intentoGuardar.value = false;
}

let elementoModal: HTMLElement | null = null;
onMounted(() => {
  elementoModal = document.getElementById('modalCrearPagoActividad');
  elementoModal?.addEventListener('show.bs.modal', limpiarFormulario);
});
onUnmounted(() => {
  elementoModal?.removeEventListener('show.bs.modal', limpiarFormulario);
});

defineExpose({ cerrar });
</script>

<template>
  <ModalBase
    id="modalCrearPagoActividad"
    icono="bi-ticket-perforated"
    titulo="Registrar Pago de Actividades"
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
        <label class="etiqueta-campo form-label mb-0">Actividades a pagar</label>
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
              <th>Actividad</th>
              <th class="text-end">Subtotal</th>
              <th style="width: 40px"></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(linea, indice) in lineas" :key="indice">
              <td>
                <select v-model="linea.id_alumno" class="form-select form-select-sm">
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
                <select v-model.number="linea.id_actividad" class="form-select form-select-sm">
                  <option :value="null" disabled>Selecciona…</option>
                  <option
                    v-for="actividad in catalogoActividades"
                    :key="actividad.id_actividad"
                    :value="actividad.id_actividad"
                    :disabled="actividadYaUsadaPorAlumno(actividad.id_actividad, linea.id_alumno, indice)"
                  >
                    {{ actividad.nombre }} (Q{{ Number(actividad.monto).toFixed(2) }})
                  </option>
                </select>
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
              <td colspan="2" class="text-end fw-semibold">Total</td>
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
