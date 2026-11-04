<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import api from '@/services/api';
import ModalBase from '@/components/modales/ModalBase.vue';
import EvitarAutoCompletado from '@/components/camposInformacion/EvitarAutoCompletado.vue';
import CampoAutocompletado from '@/components/camposInformacion/CampoAutocompletado.vue';
import { crearBuscadorListado } from '@/utils/buscadorListado';
import { textoAlumnoConCodigo, textoEncargadoConDpi, textoEncargadoDeCatalogo } from '@/utils/textoOpciones';
import { cerrarModal } from '@/utils/modal';
import { fechaLocalHoy } from '@/utils/fechaLocal';
import { etiquetaGrado, ordenarGrados } from '@/utils/ordenGrados';
import type {
  AlumnoDeEncargado,
  AlumnoOpcion,
  CicloOpcion,
  DatosNuevoPagoInscripcion,
  DescuentoProntoPagoInscripcion,
  EncargadoDeAlumno,
  EncargadoOpcion,
  GradoCatalogo,
  LineaDetalleFormulario,
  PrecioInscripcionEstimado,
} from './tipos';

const props = withDefaults(
  defineProps<{
    encargados: EncargadoOpcion[];
    ciclos: CicloOpcion[];
    grados: GradoCatalogo[];
    alumnos: AlumnoOpcion[];
    guardando?: boolean;
    error?: string | null;
  }>(),
  {
    guardando: false,
    error: null,
  },
);

const emit = defineEmits<{
  guardar: [datos: DatosNuevoPagoInscripcion];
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
  textoAlumnoConCodigo,
);

function seleccionarAlumnoBuscado(alumno: AlumnoOpcion) {
  textoAlumnoBuscado.value = obtenerTextoAlumnoBuscado(alumno);
}

// Al desactivar el modo, se limpia todo lo relacionado (incluido el encargado
// ya resuelto): si lo vuelve a activar o busca a mano, debe partir de cero.
watch(buscarPorAlumno, (activo) => {
  if (activo) return;
  limpiarBusquedaAlumnoBuscado();
  encargadosDelAlumno.value = [];
  limpiarBusquedaEncargado();
});

// Encargado(s) vinculados al alumno buscado. Si es exactamente uno, se resuelve
// solo; si hay varios (ej. papá y mamá), el cajero elige cuál usar más abajo.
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
  textoEncargadoBuscado.value = textoEncargadoDeCatalogo(props.encargados, encargado);
  idEncargadoElegido.value = encargado.id_encargado;
}

// Cuando hay varios encargados candidatos y el cajero elige uno del <select>,
// refleja el nombre en el campo (deshabilitado) de Encargado.
watch(idEncargadoElegido, (id) => {
  if (!buscarPorAlumno.value || encargadosDelAlumno.value.length <= 1) return;
  const encontrado = encargadosDelAlumno.value.find((e) => e.id_encargado === id);
  if (encontrado) textoEncargadoBuscado.value = textoEncargadoDeCatalogo(props.encargados, encontrado);
});

const alumnosDelEncargado = ref<AlumnoDeEncargado[]>([]);
const cargandoAlumnos = ref(false);
const fecha = ref(fechaLocalHoy());
const numeroComprobante = ref('');
const idCicloElegido = ref<number | null>(null);
function lineaVacia(): LineaDetalleFormulario {
  return { id_alumno: '', id_grado: null, descuentoAdicional: 0, motivoDescuento: '' };
}

const lineas = ref<LineaDetalleFormulario[]>([lineaVacia()]);
const intentoGuardar = ref(false);

// Los inputs de descuento adicional/motivo por línea quedan ocultos hasta que
// se activa este switch (va al final del modal). Al desactivarlo se limpian
// los valores ya escritos, para no enviar por accidente un descuento que ya
// no se ve en pantalla.
const aplicarDescuentoAdicional = ref(false);
watch(aplicarDescuentoAdicional, (activo) => {
  if (activo) return;
  for (const linea of lineas.value) {
    linea.descuentoAdicional = 0;
    linea.motivoDescuento = '';
  }
});

// Al elegir un encargado se cargan sus alumnos y se reinicia la tabla de líneas,
// porque las líneas ya armadas pertenecían a los alumnos del encargado anterior.
// Si se llegó aquí desde "buscar por alumno" (alumnoAPreseleccionar), la primera
// línea se deja lista con ese alumno ya elegido.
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
      alumnoAPreseleccionar.value = null;
    }
  } catch {
    alumnosDelEncargado.value = [];
  } finally {
    cargandoAlumnos.value = false;
  }
});

// Se muestran como ESTIMADO, con la misma regla que usa el backend al guardar
// (fecha del pago <= fecha_limite del ciclo), para que el cajero vea el total
// real antes de guardar y no "a ciegas". El backend vuelve a calcular todo de
// todas formas: esto no reemplaza esa validación, solo evita sorpresas.
const preciosEstimados = ref<PrecioInscripcionEstimado[]>([]);
const descuentoCiclo = ref<DescuentoProntoPagoInscripcion | null>(null);

watch(idCicloElegido, async (idCiclo) => {
  preciosEstimados.value = [];
  descuentoCiclo.value = null;
  if (!idCiclo) return;

  try {
    const [respuestaPrecios, respuestaDescuento] = await Promise.all([
      api.get('/precios-inscripcion', { params: { id_ciclo: idCiclo } }),
      api.get('/descuento-inscripcion', { params: { id_ciclo: idCiclo } }),
    ]);
    preciosEstimados.value = respuestaPrecios.data;
    descuentoCiclo.value = respuestaDescuento.data;
  } catch {
    preciosEstimados.value = [];
    descuentoCiclo.value = null;
  }
});

// true si, con la fecha de hoy (fija, no editable) y el ciclo activo, aplicaría
// el descuento por pronto pago configurado (misma comparación que hace el backend).
const aplicaDescuentoProntoPago = computed(() => {
  const limite = descuentoCiclo.value?.fecha_limite;
  return !!limite && !!fecha.value && fecha.value <= limite;
});

const descuentoProntoPagoEstimado = computed(() =>
  aplicaDescuentoProntoPago.value ? Number(descuentoCiclo.value?.monto_descuento ?? 0) : 0,
);

// Se oculta la columna entera cuando no aplica, para no ocupar espacio con un
// "—" en cada fila.
const mostrarColumnaProntoPago = computed(() => descuentoProntoPagoEstimado.value > 0);

// Alumno + Grado + Monto siempre están, más las columnas que estén visibles
// en este momento (pronto pago es 1 columna, descuento adicional son 2).
const colspanTotalEstimado = computed(
  () => 3 + (mostrarColumnaProntoPago.value ? 1 : 0) + (aplicarDescuentoAdicional.value ? 2 : 0),
);

function agregarLinea() {
  lineas.value.push(lineaVacia());
}

function quitarLinea(indice: number) {
  lineas.value.splice(indice, 1);
  if (lineas.value.length === 0) {
    lineas.value.push(lineaVacia());
  }
}

function montoEstimado(idGrado: number | null): number {
  if (!idGrado) return 0;
  const precio = preciosEstimados.value.find((p) => p.id_grado === idGrado);
  // Un precio desactivado se trata como si no existiera: el backend también
  // rechaza el pago si el grado elegido no tiene un precio activo.
  if (!precio || precio.estado === 'inactivo') return 0;
  return Number(precio.monto ?? 0);
}

function precioInactivo(idGrado: number): boolean {
  return preciosEstimados.value.find((p) => p.id_grado === idGrado)?.estado === 'inactivo';
}

// Mismo orden que el resto del sistema: de mayor a menor nivel académico y, dentro de
// Básico/Primaria, de grado más alto a más bajo (ver utils/ordenGrados.ts). GradoCatalogo
// expone `nombre`, no `grado`: se remapea para poder usar ordenarGrados()/etiquetaGrado().
const gradosOrdenados = computed(() => ordenarGrados(props.grados.map((g) => ({ ...g, grado: g.nombre }))));

// Un alumno ya agregado a otra línea no puede volver a ofrecerse: no hay
// cantidad que fusionar, así que la única forma de evitar el duplicado es
// no dejarlo seleccionar de nuevo.
function alumnoYaUsado(idAlumno: string, indiceActual: number): boolean {
  return lineas.value.some((l, i) => i !== indiceActual && l.id_alumno === idAlumno);
}

function subtotalEstimado(linea: LineaDetalleFormulario): number {
  const monto =
    montoEstimado(linea.id_grado) - descuentoProntoPagoEstimado.value - Number(linea.descuentoAdicional || 0);
  return Math.max(0, monto);
}

const totalEstimado = computed(() => lineas.value.reduce((suma, l) => suma + subtotalEstimado(l), 0));

const errorValidacion = computed(() => {
  if (!idEncargadoElegido.value) return 'Selecciona un encargado';
  if (!idCicloElegido.value) return 'No hay un ciclo escolar activo';
  if (!numeroComprobante.value) return 'Ingresa el número de comprobante';
  if (!/^[0-9]{1,10}$/.test(numeroComprobante.value)) {
    return 'El número de comprobante debe ser numérico (máximo 10 dígitos)';
  }
  if (!fecha.value) return 'La fecha es requerida';

  const lineasValidas = lineas.value.filter((l) => l.id_alumno && l.id_grado);
  if (lineasValidas.length === 0) return 'Agrega al menos una línea con alumno y grado';

  const alumnosVistos = new Set<string>();
  for (const linea of lineasValidas) {
    if (alumnosVistos.has(linea.id_alumno)) {
      return 'Ese alumno ya está agregado en el pago';
    }
    alumnosVistos.add(linea.id_alumno);

    if (Number(linea.descuentoAdicional || 0) < 0) {
      return 'El descuento adicional no puede ser negativo';
    }
    if (Number(linea.descuentoAdicional || 0) > 0 && !linea.motivoDescuento.trim()) {
      return 'Indica el motivo del descuento adicional en cada línea que lo tenga';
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
    .filter((l) => l.id_alumno && l.id_grado)
    .map((l) => ({
      id_alumno: l.id_alumno,
      id_grado: l.id_grado as number,
      descuento_adicional: Number(l.descuentoAdicional || 0),
      motivo_descuento: l.motivoDescuento.trim() || null,
    }));

  emit('guardar', {
    id_encargado: idEncargadoElegido.value as number,
    id_ciclo: idCicloElegido.value as number,
    numero_comprobante: numeroComprobante.value,
    fecha: fecha.value,
    detalle,
  });
}

function cerrar() {
  cerrarModal('modalCrearPagoInscripcion');
}

// Limpia el formulario cada vez que se abre el modal, para que no arrastre datos
// del pago registrado en la apertura anterior. El ciclo siempre es el activo
// (no se muestra ni se elige: se resuelve aquí y se envía al backend) y la fecha siempre es la de hoy
// (tampoco editable, para que nadie pueda "atrasar" la fecha y forzar el
// descuento por pronto pago).
function limpiarFormulario() {
  limpiarBusquedaEncargado();
  buscarPorAlumno.value = false;
  limpiarBusquedaAlumnoBuscado();
  encargadosDelAlumno.value = [];
  alumnosDelEncargado.value = [];
  fecha.value = fechaLocalHoy();
  numeroComprobante.value = '';
  idCicloElegido.value = props.ciclos.find((c) => c.estado === 'activo')?.id_ciclo ?? null;
  lineas.value = [lineaVacia()];
  aplicarDescuentoAdicional.value = false;
  intentoGuardar.value = false;
}

let elementoModal: HTMLElement | null = null;
onMounted(() => {
  elementoModal = document.getElementById('modalCrearPagoInscripcion');
  elementoModal?.addEventListener('show.bs.modal', limpiarFormulario);
});
onUnmounted(() => {
  elementoModal?.removeEventListener('show.bs.modal', limpiarFormulario);
});

defineExpose({ cerrar });
</script>

<template>
  <ModalBase
    id="modalCrearPagoInscripcion"
    icono="bi-credit-card"
    titulo="Registrar Pago de Inscripción"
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
        id="switchBuscarPorAlumno"
        v-model="buscarPorAlumno"
        class="form-check-input"
        type="checkbox"
        role="switch"
      />
      <label class="form-check-label small" for="switchBuscarPorAlumno">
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
        <label class="etiqueta-campo form-label"
          >Encargado <span class="text-danger">*</span></label
        >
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
        <div class="form-text">Siempre es la fecha de hoy, no se puede cambiar.</div>
      </div>
    </div>

    <div v-if="idEncargadoElegido">
      <div class="d-flex justify-content-between align-items-center mb-2">
        <label class="etiqueta-campo form-label mb-0">Alumnos a inscribir</label>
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
              <th>Grado</th>
              <th class="text-end">Monto</th>
              <th v-if="mostrarColumnaProntoPago" style="width: 110px">Desc. pronto pago</th>
              <template v-if="aplicarDescuentoAdicional">
                <th style="width: 130px">Desc. adicional</th>
                <th style="width: 160px">Motivo del descuento adicional</th>
              </template>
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
                    :disabled="alumnoYaUsado(alumno.id_alumno, indice)"
                  >
                    {{ alumno.nombre }} {{ alumno.apellido }}
                  </option>
                </select>
              </td>
              <td>
                <select v-model.number="linea.id_grado" class="form-select form-select-sm">
                  <option :value="null" disabled>Selecciona…</option>
                  <option
                    v-for="grado in gradosOrdenados"
                    :key="grado.id_grado"
                    :value="grado.id_grado"
                    :disabled="precioInactivo(grado.id_grado)"
                  >
                    {{ etiquetaGrado(grado) }}{{ precioInactivo(grado.id_grado) ? ' (precio inactivo)' : '' }}
                  </option>
                </select>
              </td>
              <td class="text-end">Q{{ montoEstimado(linea.id_grado).toFixed(2) }}</td>
              <td v-if="mostrarColumnaProntoPago" class="text-success">
                -Q{{ descuentoProntoPagoEstimado.toFixed(2) }}
              </td>
              <template v-if="aplicarDescuentoAdicional">
                <td>
                  <input
                    v-model.number="linea.descuentoAdicional"
                    type="number"
                    min="0"
                    step="0.01"
                    class="form-control form-control-sm"
                  />
                </td>
                <td>
                  <!-- Campos señuelo para engañar al autocompletado del navegador -->
                  <input
                    type="text"
                    name="falsausernameremembered"
                    style="width: 0; height: 0; position: absolute; opacity: 0; overflow: hidden; z-index: -1"
                    tabindex="-1"
                  />
                  <input
                    type="password"
                    name="falsapasswordremembered"
                    style="width: 0; height: 0; position: absolute; opacity: 0; overflow: hidden; z-index: -1"
                    tabindex="-1"
                  />
                  <input
                    v-model="linea.motivoDescuento"
                    type="text"
                    class="form-control form-control-sm"
                    placeholder="Ej. hermanos"
                    :required="Number(linea.descuentoAdicional || 0) > 0"
                    autocomplete="off"
                    autocorrect="off"
                    autocapitalize="off"
                    spellcheck="false"
                    data-form-type="other"
                    data-lpignore="true"
                    data-1p-ignore
                  />
                </td>
              </template>
              <td class="text-end fw-semibold">Q{{ subtotalEstimado(linea).toFixed(2) }}</td>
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
              <td :colspan="colspanTotalEstimado" class="text-end fw-semibold">Total estimado</td>
              <td class="text-end fw-semibold">Q{{ totalEstimado.toFixed(2) }}</td>
              <td></td>
            </tr>
          </tfoot>
        </table>
        <p class="text-secondary small mb-0">
          El total es un estimado con la fecha y los descuentos indicados; el sistema vuelve a
          calcular todo al guardar.
        </p>

        <div class="form-check form-switch mt-3">
          <input
            id="switchDescuentoAdicionalPago"
            v-model="aplicarDescuentoAdicional"
            class="form-check-input"
            type="checkbox"
            role="switch"
          />
          <label class="form-check-label small" for="switchDescuentoAdicionalPago">
            ¿Se aplicará un descuento adicional?
          </label>
        </div>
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
