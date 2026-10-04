<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import api from '@/services/api';
import ModalBase from '@/components/modales/ModalBase.vue';
import EvitarAutoCompletado from '@/components/camposInformacion/EvitarAutoCompletado.vue';
import CampoAutocompletado from '@/components/camposInformacion/CampoAutocompletado.vue';
import { crearBuscadorListado } from '@/utils/buscadorListado';
import { cerrarModal } from '@/utils/modal';
import { fechaLocalHoy } from '@/utils/fechaLocal';
import { NOMBRES_MESES } from '@/utils/meses';
import type {
  AlumnoDeEncargado,
  AlumnoOpcion,
  CicloOpcion,
  DatosNuevoPagoMensualidad,
  EncargadoDeAlumno,
  EncargadoOpcion,
  GradoCatalogo,
  InscripcionActivaOpcion,
  LineaMensualidadFormulario,
  NivelEducativoOpcion,
} from './tipos';

const props = withDefaults(
  defineProps<{
    encargados: EncargadoOpcion[];
    alumnos: AlumnoOpcion[];
    inscripciones: InscripcionActivaOpcion[];
    grados: GradoCatalogo[];
    niveles: NivelEducativoOpcion[];
    ciclos: CicloOpcion[];
    guardando?: boolean;
    error?: string | null;
  }>(),
  {
    guardando: false,
    error: null,
  },
);

const emit = defineEmits<{
  guardar: [datos: DatosNuevoPagoMensualidad];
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
  (e) => `${e.nombre} ${e.apellido}`,
);

function seleccionarEncargado(encargado: EncargadoOpcion) {
  textoEncargadoBuscado.value = obtenerTextoEncargado(encargado);
}

// Modo alterno para cuando no se tiene a mano el nombre del encargado: se busca
// por el nombre del alumno y el sistema resuelve su(s) encargado(s) vinculados.
const buscarPorAlumno = ref(false);

const alumnosRef = computed(() => props.alumnos);
const {
  textoBuscado: textoAlumnoBuscado,
  idElegido: idAlumnoBuscadoElegido,
  opcionesFiltradas: alumnosFiltrados,
  obtenerTexto: obtenerTextoAlumnoBuscado,
  limpiar: limpiarBusquedaAlumnoBuscado,
} = crearBuscadorListado(
  alumnosRef,
  (a) => a.id_alumno,
  (a) => `${a.nombre} ${a.apellido}`,
);

function seleccionarAlumnoBuscado(alumno: AlumnoOpcion) {
  textoAlumnoBuscado.value = obtenerTextoAlumnoBuscado(alumno);
}

watch(buscarPorAlumno, (activo) => {
  if (activo) return;
  limpiarBusquedaAlumnoBuscado();
  encargadosDelAlumno.value = [];
  limpiarBusquedaEncargado();
});

const encargadosDelAlumno = ref<EncargadoDeAlumno[]>([]);
const cargandoEncargadosDelAlumno = ref(false);
const alumnoAPreseleccionar = ref<string | null>(null);

watch(idAlumnoBuscadoElegido, async (idAlumno) => {
  encargadosDelAlumno.value = [];
  limpiarBusquedaEncargado();
  if (!idAlumno) return;

  cargandoEncargadosDelAlumno.value = true;
  try {
    const response = await api.get(`/alumnos/${idAlumno}/encargados`);
    const activos: EncargadoDeAlumno[] = response.data.filter((e: EncargadoDeAlumno) => e.estado === 'activo');
    encargadosDelAlumno.value = activos;
    alumnoAPreseleccionar.value = idAlumno;
    if (activos.length === 1 && activos[0]) {
      resolverEncargado(activos[0]);
    }
  } catch {
    encargadosDelAlumno.value = [];
  } finally {
    cargandoEncargadosDelAlumno.value = false;
  }
});

function resolverEncargado(encargado: EncargadoDeAlumno) {
  textoEncargadoBuscado.value = `${encargado.nombre} ${encargado.apellido}`;
  idEncargadoElegido.value = encargado.id_encargado;
}

watch(idEncargadoElegido, (id) => {
  if (!buscarPorAlumno.value || encargadosDelAlumno.value.length <= 1) return;
  const encontrado = encargadosDelAlumno.value.find((e) => e.id_encargado === id);
  if (encontrado) textoEncargadoBuscado.value = `${encontrado.nombre} ${encontrado.apellido}`;
});

const alumnosDelEncargado = ref<AlumnoDeEncargado[]>([]);
const cargandoAlumnos = ref(false);
const fecha = ref(fechaLocalHoy());
const numeroComprobante = ref('');

function lineaVacia(): LineaMensualidadFormulario {
  return {
    id_alumno: '',
    id_inscripcion: null,
    id_grado: null,
    mesesDisponibles: [],
    mesesElegidos: new Set<string>(),
    cargandoMeses: false,
    sinInscripcionActiva: false,
  };
}

const lineas = ref<LineaMensualidadFormulario[]>([lineaVacia()]);
const intentoGuardar = ref(false);

// No puede haber más de un ciclo activo a la vez, así que este campo no se
// deja elegir: siempre es el ciclo activo (el backend también lo resuelve así,
// nunca se manda id_ciclo desde aquí).
const cicloActivoTexto = computed(() => {
  const activo = props.ciclos.find((c) => c.estado === 'activo');
  return activo ? `${activo.anio}` : 'No hay un ciclo activo';
});

watch(idEncargadoElegido, async (id) => {
  alumnosDelEncargado.value = [];
  lineas.value = [lineaVacia()];
  if (!id) return;

  cargandoAlumnos.value = true;
  try {
    const response = await api.get(`/encargados/${id}/alumnos`);
    alumnosDelEncargado.value = response.data;
    if (alumnoAPreseleccionar.value) {
      lineas.value = [{ ...lineaVacia(), id_alumno: alumnoAPreseleccionar.value }];
      await onAlumnoSeleccionado(0);
      alumnoAPreseleccionar.value = null;
    }
  } catch {
    alumnosDelEncargado.value = [];
  } finally {
    cargandoAlumnos.value = false;
  }
});

// Al elegir un alumno en una línea se resuelve su inscripción activa del ciclo
// (id_inscripcion + id_grado) y se consultan sus meses pendientes de pago. Un
// alumno sin inscripción activa este ciclo no puede cobrarse (mismo criterio
// que valida el backend al guardar).
async function onAlumnoSeleccionado(indice: number) {
  const linea = lineas.value[indice];
  if (!linea) return;

  linea.id_inscripcion = null;
  linea.id_grado = null;
  linea.mesesDisponibles = [];
  linea.mesesElegidos = new Set<string>();
  linea.sinInscripcionActiva = false;

  if (!linea.id_alumno) return;

  const inscripcion = props.inscripciones.find((i) => i.id_alumno === linea.id_alumno);
  if (!inscripcion) {
    linea.sinInscripcionActiva = true;
    return;
  }
  linea.id_inscripcion = inscripcion.id_inscripcion;
  linea.id_grado = inscripcion.id_grado;

  linea.cargandoMeses = true;
  try {
    const response = await api.get(`/pagos-mensualidades/meses-pendientes/${inscripcion.id_inscripcion}`);
    linea.mesesDisponibles = response.data;
  } catch {
    linea.mesesDisponibles = [];
  } finally {
    linea.cargandoMeses = false;
  }
}

// El monto es el de nivel_educativo.monto_mensual (no varía entre meses de un
// mismo alumno): cadena id_grado -> id_nivel -> monto_mensual, usando los
// mismos catálogos que ya carga la pantalla padre.
function montoMensualDeLinea(linea: LineaMensualidadFormulario): number {
  if (!linea.id_grado) return 0;
  const grado = props.grados.find((g) => g.id_grado === linea.id_grado);
  if (!grado) return 0;
  const nivel = props.niveles.find((n) => n.id_nivel === grado.id_nivel);
  return Number(nivel?.monto_mensual ?? 0);
}

function claveMes(mp: { mes: number; anio: number }): string {
  return `${mp.mes}-${mp.anio}`;
}

function mesElegido(linea: LineaMensualidadFormulario, mp: { mes: number; anio: number }): boolean {
  return linea.mesesElegidos.has(claveMes(mp));
}

function alternarMes(linea: LineaMensualidadFormulario, mp: { mes: number; anio: number }) {
  const clave = claveMes(mp);
  if (linea.mesesElegidos.has(clave)) {
    linea.mesesElegidos.delete(clave);
  } else {
    linea.mesesElegidos.add(clave);
  }
}

function subtotalLinea(linea: LineaMensualidadFormulario): number {
  return montoMensualDeLinea(linea) * linea.mesesElegidos.size;
}

const totalEstimado = computed(() => lineas.value.reduce((suma, l) => suma + subtotalLinea(l), 0));

function agregarLinea() {
  lineas.value.push(lineaVacia());
}

function quitarLinea(indice: number) {
  lineas.value.splice(indice, 1);
  if (lineas.value.length === 0) {
    lineas.value.push(lineaVacia());
  }
}

// Un alumno ya agregado a otra línea no puede volver a ofrecerse.
function alumnoYaUsado(idAlumno: string, indiceActual: number): boolean {
  return lineas.value.some((l, i) => i !== indiceActual && l.id_alumno === idAlumno);
}

const errorValidacion = computed(() => {
  if (!idEncargadoElegido.value) return 'Selecciona un encargado';

  if (!numeroComprobante.value) return 'Ingresa el número de comprobante';
  if (!/^[0-9]{1,10}$/.test(numeroComprobante.value)) {
    return 'El número de comprobante debe ser numérico (máximo 10 dígitos)';
  }

  const lineasConAlumno = lineas.value.filter((l) => l.id_alumno);
  if (lineasConAlumno.length === 0) return 'Agrega al menos un alumno';

  for (const linea of lineasConAlumno) {
    if (linea.sinInscripcionActiva) {
      return 'Uno de los alumnos no tiene una inscripción activa en el ciclo escolar actual';
    }
  }

  const lineasValidas = lineasConAlumno.filter((l) => l.mesesElegidos.size > 0);
  if (lineasValidas.length === 0) return 'Selecciona al menos un mes a pagar para algún alumno';

  return null;
});

const mensajeError = computed(() => props.error ?? (intentoGuardar.value ? errorValidacion.value : null));

function guardar() {
  intentoGuardar.value = true;
  if (errorValidacion.value) return;

  const detalle = lineas.value
    .filter((l) => l.id_alumno && l.id_inscripcion && l.mesesElegidos.size > 0)
    .flatMap((l) =>
      Array.from(l.mesesElegidos).map((clave) => {
        const [mesTexto, anioTexto] = clave.split('-');
        return {
          id_alumno: l.id_alumno,
          id_inscripcion: l.id_inscripcion as number,
          mes: Number(mesTexto),
          anio: Number(anioTexto),
        };
      }),
    );

  emit('guardar', {
    id_encargado: idEncargadoElegido.value as number,
    numero_comprobante: numeroComprobante.value,
    fecha: fecha.value,
    detalle,
  });
}

function cerrar() {
  cerrarModal('modalCrearPagoMensualidad');
}

// Limpia el formulario cada vez que se abre el modal. El ciclo siempre es el
// activo y la fecha siempre es la de hoy (ninguno editable: el backend los
// resuelve igual, mostrarlos fijos evita que parezca que se pueden cambiar).
function limpiarFormulario() {
  limpiarBusquedaEncargado();
  buscarPorAlumno.value = false;
  limpiarBusquedaAlumnoBuscado();
  encargadosDelAlumno.value = [];
  alumnosDelEncargado.value = [];
  fecha.value = fechaLocalHoy();
  numeroComprobante.value = '';
  lineas.value = [lineaVacia()];
  intentoGuardar.value = false;
}

let elementoModal: HTMLElement | null = null;
onMounted(() => {
  elementoModal = document.getElementById('modalCrearPagoMensualidad');
  elementoModal?.addEventListener('show.bs.modal', limpiarFormulario);
});
onUnmounted(() => {
  elementoModal?.removeEventListener('show.bs.modal', limpiarFormulario);
});

defineExpose({ cerrar });
</script>

<template>
  <ModalBase
    id="modalCrearPagoMensualidad"
    icono="bi-calendar-check"
    titulo="Registrar Pago de Mensualidad"
    tamano="grande"
    texto-guardar="Registrar Pago"
    texto-guardando="Registrando…"
    :error="mensajeError"
    :guardando="guardando"
    @guardar="guardar"
  >
    <EvitarAutoCompletado />

    <div class="form-check form-switch mb-3">
      <input
        id="switchBuscarPorAlumnoMensualidad"
        v-model="buscarPorAlumno"
        class="form-check-input"
        type="checkbox"
        role="switch"
      />
      <label class="form-check-label small" for="switchBuscarPorAlumnoMensualidad">
        ¿Necesita hacer la búsqueda por alumno?
      </label>
    </div>

    <div v-if="buscarPorAlumno" class="mb-3">
      <label class="etiqueta-campo form-label">Buscar por Alumno <span class="text-danger">*</span></label>
      <CampoAutocompletado
        v-model="textoAlumnoBuscado"
        :opciones="alumnosFiltrados"
        :obtener-texto="obtenerTextoAlumnoBuscado"
        placeholder="Escribe para buscar un alumno…"
        ancho-maximo="100%"
        @seleccionar="seleccionarAlumnoBuscado"
      />
      <div v-if="idAlumnoBuscadoElegido" class="small mt-1">
        <span v-if="cargandoEncargadosDelAlumno" class="text-secondary">Buscando encargado…</span>
        <span v-else-if="encargadosDelAlumno.length === 0" class="text-danger">
          Este alumno no tiene un encargado activo vinculado.
        </span>
        <template v-else-if="encargadosDelAlumno.length > 1">
          <label class="etiqueta-campo form-label mt-2 mb-1">
            Este alumno tiene varios encargados. ¿Con cuál se registra el pago?
          </label>
          <select v-model.number="idEncargadoElegido" class="form-select form-select-sm" style="max-width: 320px">
            <option :value="null" disabled>Selecciona…</option>
            <option v-for="enc in encargadosDelAlumno" :key="enc.id_encargado" :value="enc.id_encargado">
              {{ enc.nombre }} {{ enc.apellido }}
            </option>
          </select>
        </template>
        <span v-else class="text-success">
          Encargado encontrado: {{ encargadosDelAlumno[0]?.nombre }} {{ encargadosDelAlumno[0]?.apellido }}
        </span>
      </div>
    </div>

    <div class="row">
      <div class="col-12 col-md-6 mb-3">
        <label class="etiqueta-campo form-label">Encargado <span class="text-danger">*</span></label>
        <CampoAutocompletado
          v-model="textoEncargadoBuscado"
          :opciones="encargadosFiltrados"
          :obtener-texto="obtenerTextoEncargado"
          placeholder="Escribe para buscar un encargado…"
          ancho-maximo="100%"
          :disabled="buscarPorAlumno"
          @seleccionar="seleccionarEncargado"
        />
      </div>
      <div class="col-12 col-md-3 mb-3">
        <label class="etiqueta-campo form-label text-nowrap">No. Comprobante <span class="text-danger">*</span></label>
        <input
          v-model="numeroComprobante"
          type="text"
          inputmode="numeric"
          maxlength="10"
          class="form-control"
          placeholder="Ej. 0001234"
        />
      </div>
      <div class="col-12 col-md-3 mb-3">
        <label class="etiqueta-campo form-label">Fecha</label>
        <input v-model="fecha" type="date" class="form-control" disabled />
        <div class="form-text">Siempre es hoy.</div>
      </div>
      <div class="col-12 col-md-3 mb-3">
        <label class="etiqueta-campo form-label">Ciclo Escolar</label>
        <input type="text" class="form-control" :value="cicloActivoTexto" disabled />
        <div class="form-text">Siempre es el ciclo activo, no se puede cambiar.</div>
      </div>
    </div>

    <div v-if="idEncargadoElegido">
      <div class="d-flex justify-content-between align-items-center mb-2">
        <label class="etiqueta-campo form-label mb-0">Alumnos y meses a pagar</label>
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
              <th style="width: 200px">Alumno</th>
              <th style="width: 90px">Monto/mes</th>
              <th>Meses pendientes</th>
              <th class="text-end" style="width: 100px">Subtotal</th>
              <th style="width: 40px"></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(linea, indice) in lineas" :key="indice">
              <td>
                <select
                  v-model="linea.id_alumno"
                  class="form-select form-select-sm"
                  @change="onAlumnoSeleccionado(indice)"
                >
                  <option value="" disabled>Selecciona…</option>
                  <option
                    v-for="alumno in alumnosDelEncargado"
                    :key="alumno.id_alumno"
                    :value="alumno.id_alumno"
                    :disabled="alumnoYaUsado(alumno.id_alumno, indice)"
                  >
                    {{ alumno.nombre }} {{ alumno.apellido }}
                  </option>
                </select>
              </td>
              <td>
                <span v-if="linea.id_alumno && !linea.sinInscripcionActiva">
                  Q{{ montoMensualDeLinea(linea).toFixed(2) }}
                </span>
                <span v-else class="text-secondary">—</span>
              </td>
              <td>
                <span v-if="!linea.id_alumno" class="text-secondary small">Elige un alumno primero</span>
                <span v-else-if="linea.sinInscripcionActiva" class="text-danger small">
                  Este alumno no tiene inscripción activa en el ciclo actual.
                </span>
                <span v-else-if="linea.cargandoMeses" class="text-secondary small">Cargando meses pendientes…</span>
                <span v-else-if="linea.mesesDisponibles.length === 0" class="text-success small">
                  No tiene mensualidades pendientes en este ciclo.
                </span>
                <div v-else class="d-flex flex-wrap gap-2">
                  <label
                    v-for="mp in linea.mesesDisponibles"
                    :key="claveMes(mp)"
                    class="form-check form-check-inline mensualidad-pill m-0"
                    :class="{ elegido: mesElegido(linea, mp) }"
                  >
                    <input
                      class="form-check-input"
                      type="checkbox"
                      :checked="mesElegido(linea, mp)"
                      @change="alternarMes(linea, mp)"
                    />
                    <span class="form-check-label small">{{ NOMBRES_MESES[mp.mes - 1] }} {{ mp.anio }}</span>
                  </label>
                </div>
              </td>
              <td class="text-end fw-semibold">Q{{ subtotalLinea(linea).toFixed(2) }}</td>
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
              <td colspan="3" class="text-end fw-semibold">Total estimado</td>
              <td class="text-end fw-semibold">Q{{ totalEstimado.toFixed(2) }}</td>
              <td></td>
            </tr>
          </tfoot>
        </table>
        <p class="text-secondary small mb-0">
          El total es un estimado; el sistema vuelve a calcular cada monto al guardar.
        </p>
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

.mensualidad-pill {
  padding: 0.2rem 0.5rem;
  border: 1px solid var(--bs-border-color);
  border-radius: 999px;
}

.mensualidad-pill.elegido {
  background: var(--bs-primary);
  border-color: var(--bs-primary);
}

.mensualidad-pill.elegido .form-check-label {
  color: #fff;
}
</style>
