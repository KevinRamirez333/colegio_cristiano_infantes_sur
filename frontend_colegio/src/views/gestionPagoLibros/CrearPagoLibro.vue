<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import api from '@/services/api';
import ModalBase from '@/components/modales/ModalBase.vue';
import CampoAutocompletado from '@/components/camposInformacion/CampoAutocompletado.vue';
import CampoFechaConAtraso from '@/components/camposInformacion/CampoFechaConAtraso.vue';
import { crearBuscadorListado } from '@/utils/buscadorListado';
import { textoAlumnoConCodigo, textoEncargadoConDpi, textoEncargadoDeCatalogo } from '@/utils/textoOpciones';
import { cerrarModal } from '@/utils/modal';
import { fechaLocalHoy } from '@/utils/fechaLocal';
import type {
  AlumnoDeEncargado,
  AlumnoOpcion,
  BloqueAlumnoFormulario,
  CicloOpcion,
  DatosNuevoPagoLibro,
  EncargadoDeAlumno,
  EncargadoOpcion,
  InscripcionResumen,
  LibroCatalogo,
  LibroDeGradoVinculo,
  PaqueteOpcion,
} from './tipos';

const props = withDefaults(
  defineProps<{
    encargados: EncargadoOpcion[];
    ciclos: CicloOpcion[];
    alumnos: AlumnoOpcion[];
    inscripciones: InscripcionResumen[];
    libros: LibroCatalogo[];
    paquetes: PaqueteOpcion[];
    guardando?: boolean;
    error?: string | null;
  }>(),
  {
    guardando: false,
    error: null,
  },
);

const emit = defineEmits<{
  guardar: [datos: DatosNuevoPagoLibro];
}>();

// --- Encargado (buscador) + modo alterno "buscar por alumno" ---
// Calcado tal cual de CrearPagoInscripcion.vue: mismo componente, mismo flujo de
// resolución de encargado(s) a partir de un alumno buscado.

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
  textoEncargadoBuscado.value = textoEncargadoDeCatalogo(props.encargados, encargado);
  idEncargadoElegido.value = encargado.id_encargado;
}

watch(idEncargadoElegido, (id) => {
  if (!buscarPorAlumno.value || encargadosDelAlumno.value.length <= 1) return;
  const encontrado = encargadosDelAlumno.value.find((e) => e.id_encargado === id);
  if (encontrado) textoEncargadoBuscado.value = textoEncargadoDeCatalogo(props.encargados, encontrado);
});

// --- Ciclo (fijo al activo) y fecha ---
// A diferencia de Pago-Inscripciones, la fecha SÍ es editable: el bloqueo de fecha
// en ese módulo existe solo para proteger el descuento por pronto pago, que este
// módulo no tiene.
const idCicloActivo = computed(() => props.ciclos.find((c) => c.estado === 'activo')?.id_ciclo ?? null);
const cicloActivoTexto = computed(() => {
  const activo = props.ciclos.find((c) => c.estado === 'activo');
  return activo ? `${activo.descripcion || activo.anio} (Activo)` : 'No hay un ciclo activo';
});
const fecha = ref(fechaLocalHoy());
const motivoFecha = ref('');

// --- Bloques por alumno ---

function bloqueVacio(): BloqueAlumnoFormulario {
  return {
    id_alumno: '',
    idGrado: null,
    gradoNombre: null,
    gradoResuelto: false,
    resolviendoGrado: false,
    librosDelGrado: [],
    librosSeleccionados: [],
    quiereTodoElPaquete: false,
    paquetesDelGrado: [],
    idPaqueteElegido: null,
  };
}

const alumnosDelEncargado = ref<AlumnoDeEncargado[]>([]);
const cargandoAlumnos = ref(false);
const bloques = ref<BloqueAlumnoFormulario[]>([bloqueVacio()]);
const intentoGuardar = ref(false);

// Al elegir un encargado se cargan sus alumnos y se reinicia la tabla de bloques,
// porque los bloques ya armados pertenecían a los alumnos del encargado anterior.
watch(idEncargadoElegido, async (id) => {
  alumnosDelEncargado.value = [];
  bloques.value = [bloqueVacio()];
  if (!id) return;

  cargandoAlumnos.value = true;
  try {
    const response = await api.get(`/encargados/${id}/alumnos`);
    alumnosDelEncargado.value = response.data;
    if (alumnoAPreseleccionar.value) {
      bloques.value = [{ ...bloqueVacio(), id_alumno: alumnoAPreseleccionar.value }];
      onAlumnoElegido(bloques.value[0] as BloqueAlumnoFormulario);
      alumnoAPreseleccionar.value = null;
    }
  } catch {
    alumnosDelEncargado.value = [];
  } finally {
    cargandoAlumnos.value = false;
  }
});

// Resuelve el grado del alumno buscando su inscripción activa en el ciclo activo, y
// con ese grado carga los libros disponibles (cruzados contra el catálogo con precio)
// y los paquetes de ese grado.
async function onAlumnoElegido(bloque: BloqueAlumnoFormulario) {
  bloque.idGrado = null;
  bloque.gradoNombre = null;
  bloque.gradoResuelto = false;
  bloque.librosDelGrado = [];
  bloque.librosSeleccionados = [];
  bloque.quiereTodoElPaquete = false;
  bloque.paquetesDelGrado = [];
  bloque.idPaqueteElegido = null;

  if (!bloque.id_alumno || !idCicloActivo.value) return;

  const inscripcion = props.inscripciones.find(
    (i) => i.id_alumno === bloque.id_alumno && i.id_ciclo === idCicloActivo.value && i.estado === 'activo',
  );
  bloque.gradoResuelto = true;
  if (!inscripcion) return;

  bloque.idGrado = inscripcion.id_grado;
  bloque.gradoNombre = inscripcion.grado;
  bloque.resolviendoGrado = true;
  try {
    const response = await api.get(`/grados/${inscripcion.id_grado}/libros`);
    const vinculados: LibroDeGradoVinculo[] = response.data.filter((v: LibroDeGradoVinculo) => v.estado === 'activo');
    bloque.librosDelGrado = vinculados
      .map((v) => props.libros.find((l) => l.id_libro === v.id_libro))
      .filter((l): l is LibroCatalogo => !!l && l.estado === 'activo')
      .map((l) => ({ id_libro: l.id_libro, nombre: l.nombre, monto: Number(l.monto), existencias: l.existencias }));
    bloque.paquetesDelGrado = props.paquetes.filter(
      (p) => p.id_grado === inscripcion.id_grado && p.estado === 'activo',
    );
  } catch {
    bloque.librosDelGrado = [];
    bloque.paquetesDelGrado = [];
  } finally {
    bloque.resolviendoGrado = false;
  }
}

function alternarModoPaquete(bloque: BloqueAlumnoFormulario, activo: boolean) {
  bloque.quiereTodoElPaquete = activo;
  if (activo) {
    bloque.librosSeleccionados = [];
    bloque.idPaqueteElegido = bloque.paquetesDelGrado.length === 1 ? (bloque.paquetesDelGrado[0]?.id_paquete ?? null) : null;
  } else {
    bloque.idPaqueteElegido = null;
  }
}

function alternarLibroSeleccionado(bloque: BloqueAlumnoFormulario, idLibro: number, marcado: boolean) {
  if (marcado) {
    if (!bloque.librosSeleccionados.includes(idLibro)) bloque.librosSeleccionados.push(idLibro);
  } else {
    bloque.librosSeleccionados = bloque.librosSeleccionados.filter((id) => id !== idLibro);
  }
}

function agregarAlumno() {
  bloques.value.push(bloqueVacio());
}

function quitarAlumno(indice: number) {
  bloques.value.splice(indice, 1);
  if (bloques.value.length === 0) {
    bloques.value.push(bloqueVacio());
  }
}

function alumnoYaUsado(idAlumno: string, indiceActual: number): boolean {
  return bloques.value.some((b, i) => i !== indiceActual && b.id_alumno === idAlumno);
}

function nombreAlumno(idAlumno: string): string {
  const alumno = alumnosDelEncargado.value.find((a) => a.id_alumno === idAlumno);
  return alumno ? `${alumno.nombre} ${alumno.apellido}` : idAlumno;
}

function paqueteElegido(bloque: BloqueAlumnoFormulario): PaqueteOpcion | undefined {
  return bloque.paquetesDelGrado.find((p) => p.id_paquete === bloque.idPaqueteElegido);
}

function subtotalBloque(bloque: BloqueAlumnoFormulario): number {
  if (bloque.quiereTodoElPaquete) {
    return Number(paqueteElegido(bloque)?.monto ?? 0);
  }
  return bloque.librosDelGrado
    .filter((l) => bloque.librosSeleccionados.includes(l.id_libro))
    .reduce((suma, l) => suma + l.monto, 0);
}

const totalEstimado = computed(() => bloques.value.reduce((suma, b) => suma + subtotalBloque(b), 0));

const errorValidacion = computed(() => {
  if (!idEncargadoElegido.value) return 'Selecciona un encargado';
  if (fecha.value !== fechaLocalHoy() && !motivoFecha.value.trim()) return 'Indica el motivo de la fecha';
  if (!idCicloActivo.value) return 'No hay un ciclo escolar activo';
  if (!fecha.value) return 'La fecha es requerida';

  const bloquesConAlumno = bloques.value.filter((b) => b.id_alumno);
  if (bloquesConAlumno.length === 0) return 'Agrega al menos un alumno';

  const vistos = new Set<string>();
  for (const bloque of bloquesConAlumno) {
    if (vistos.has(bloque.id_alumno)) return 'Ese alumno ya está agregado en el pago';
    vistos.add(bloque.id_alumno);

    const tieneLibros = !bloque.quiereTodoElPaquete && bloque.librosSeleccionados.length > 0;
    const tienePaquete = bloque.quiereTodoElPaquete && !!bloque.idPaqueteElegido;
    if (!tieneLibros && !tienePaquete) {
      return `Selecciona al menos un libro o un paquete para ${nombreAlumno(bloque.id_alumno)}`;
    }
  }
  return null;
});

const mensajeError = computed(() => props.error ?? (intentoGuardar.value ? errorValidacion.value : null));

function guardar() {
  intentoGuardar.value = true;
  if (errorValidacion.value) return;

  const detalle: DatosNuevoPagoLibro['detalle'] = [];
  for (const bloque of bloques.value) {
    if (!bloque.id_alumno) continue;
    if (bloque.quiereTodoElPaquete && bloque.idPaqueteElegido) {
      detalle.push({ id_alumno: bloque.id_alumno, tipo: 'paquete', id_paquete: bloque.idPaqueteElegido });
    } else {
      for (const idLibro of bloque.librosSeleccionados) {
        detalle.push({ id_alumno: bloque.id_alumno, tipo: 'libro', id_libro: idLibro });
      }
    }
  }

  emit('guardar', {
    id_encargado: idEncargadoElegido.value as number,
    id_ciclo: idCicloActivo.value as number,
    fecha: fecha.value,
    // Solo se manda cuando la fecha no es hoy; con la fecha de hoy no hace falta.
    motivo_bitacora: fecha.value !== fechaLocalHoy() ? motivoFecha.value.trim() : '',
    detalle,
  });
}

function cerrar() {
  cerrarModal('modalCrearPagoLibro');
}

function limpiarFormulario() {
  limpiarBusquedaEncargado();
  buscarPorAlumno.value = false;
  limpiarBusquedaAlumnoBuscado();
  encargadosDelAlumno.value = [];
  alumnosDelEncargado.value = [];
  fecha.value = fechaLocalHoy();
  motivoFecha.value = '';
  bloques.value = [bloqueVacio()];
  intentoGuardar.value = false;
}

let elementoModal: HTMLElement | null = null;
onMounted(() => {
  elementoModal = document.getElementById('modalCrearPagoLibro');
  elementoModal?.addEventListener('show.bs.modal', limpiarFormulario);
});
onUnmounted(() => {
  elementoModal?.removeEventListener('show.bs.modal', limpiarFormulario);
});

defineExpose({ cerrar });
</script>

<template>
  <ModalBase
    id="modalCrearPagoLibro"
    icono="bi-journal-richtext"
    titulo="Registrar Pago de Libros"
    tamano="grande"
    texto-guardar="Registrar Pago"
    texto-guardando="Registrando…"
    :error="mensajeError"
    :guardando="guardando"
    @guardar="guardar"
  >
    <div class="form-check form-switch mb-3">
      <input
        id="switchBuscarPorAlumnoLibro"
        v-model="buscarPorAlumno"
        class="form-check-input"
        type="checkbox"
        role="switch"
      />
      <label class="form-check-label small" for="switchBuscarPorAlumnoLibro">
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
        <label class="etiqueta-campo form-label">Ciclo Escolar</label>
        <input type="text" class="form-control" :value="cicloActivoTexto" disabled />
        <div class="form-text">Siempre es el ciclo activo, no se puede cambiar.</div>
      </div>
      <div class="col-12 col-md-3">
        <CampoFechaConAtraso v-model:fecha="fecha" v-model:motivo="motivoFecha" />
      </div>
    </div>

    <div v-if="idEncargadoElegido">
      <div class="d-flex justify-content-between align-items-center mb-2">
        <label class="etiqueta-campo form-label mb-0">Alumnos y libros a comprar</label>
        <button type="button" class="btn btn-sm btn-outline-primary" @click="agregarAlumno">
          <i class="bi bi-plus-lg me-1"></i>Agregar alumno
        </button>
      </div>

      <div v-if="cargandoAlumnos" class="text-secondary small py-2">Cargando alumnos del encargado…</div>
      <div v-else-if="alumnosDelEncargado.length === 0" class="text-secondary small py-2">
        Este encargado no tiene alumnos asociados.
      </div>
      <template v-else>
        <div v-for="(bloque, indice) in bloques" :key="indice" class="bloque-alumno p-3 rounded-3 mb-3">
          <div class="d-flex gap-2 align-items-end mb-2">
            <div class="flex-grow-1">
              <label class="etiqueta-campo form-label">Alumno</label>
              <select
                v-model="bloque.id_alumno"
                class="form-select form-select-sm"
                @change="onAlumnoElegido(bloque)"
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
            </div>
            <button
              type="button"
              class="btn btn-sm btn-outline-danger"
              title="Quitar alumno"
              :disabled="bloques.length === 1 && !bloque.id_alumno"
              @click="quitarAlumno(indice)"
            >
              <i class="bi bi-trash"></i>
            </button>
          </div>

          <template v-if="bloque.id_alumno">
            <div v-if="bloque.resolviendoGrado" class="text-secondary small py-2">Buscando grado del alumno…</div>
            <div v-else-if="bloque.gradoResuelto && !bloque.idGrado" class="text-danger small py-2">
              Este alumno no tiene una inscripción activa en el ciclo actual, no se puede saber su grado.
            </div>
            <template v-else-if="bloque.idGrado">
              <div class="small text-secondary mb-2">
                Grado: <span class="fw-semibold text-dark text-capitalize">{{ bloque.gradoNombre }}</span>
              </div>

              <div v-if="!bloque.quiereTodoElPaquete">
                <div v-if="bloque.librosDelGrado.length === 0" class="text-secondary small mb-2">
                  Este grado no tiene libros asignados en Gestión de Libros.
                </div>
                <div v-else class="table-responsive mb-2">
                  <table class="table table-sm align-middle mb-0">
                    <tbody>
                      <tr v-for="libro in bloque.librosDelGrado" :key="libro.id_libro">
                        <td style="width: 30px">
                          <input
                            class="form-check-input"
                            type="checkbox"
                            :checked="bloque.librosSeleccionados.includes(libro.id_libro)"
                            :disabled="libro.existencias < 1"
                            @change="alternarLibroSeleccionado(bloque, libro.id_libro, ($event.target as HTMLInputElement).checked)"
                          />
                        </td>
                        <td class="text-capitalize">
                          {{ libro.nombre }}
                          <span v-if="libro.existencias < 1" class="text-danger small">(sin existencias)</span>
                        </td>
                        <td class="text-end">Q{{ libro.monto.toFixed(2) }}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              <div v-else class="mb-2">
                <div v-if="bloque.paquetesDelGrado.length === 0" class="text-secondary small">
                  No hay un paquete configurado para este grado.
                </div>
                <div v-else-if="bloque.paquetesDelGrado.length === 1" class="small">
                  Paquete: <span class="fw-semibold text-dark">{{ bloque.paquetesDelGrado[0]?.nombre }}</span>
                  — Q{{ Number(bloque.paquetesDelGrado[0]?.monto ?? 0).toFixed(2) }}
                </div>
                <div v-else>
                  <label class="etiqueta-campo form-label">Paquete</label>
                  <select v-model.number="bloque.idPaqueteElegido" class="form-select form-select-sm" style="max-width: 320px">
                    <option :value="null" disabled>Selecciona un paquete…</option>
                    <option v-for="paquete in bloque.paquetesDelGrado" :key="paquete.id_paquete" :value="paquete.id_paquete">
                      {{ paquete.nombre }} — Q{{ Number(paquete.monto).toFixed(2) }}
                    </option>
                  </select>
                </div>
              </div>

              <div class="form-check form-switch mb-2">
                <input
                  :id="`switchPaquete-${indice}`"
                  class="form-check-input"
                  type="checkbox"
                  role="switch"
                  :checked="bloque.quiereTodoElPaquete"
                  :disabled="bloque.paquetesDelGrado.length === 0"
                  @change="alternarModoPaquete(bloque, ($event.target as HTMLInputElement).checked)"
                />
                <label class="form-check-label small" :for="`switchPaquete-${indice}`">
                  ¿Desea todos los libros (paquete)?
                </label>
              </div>

              <div class="text-end small fw-semibold">
                Subtotal: Q{{ subtotalBloque(bloque).toFixed(2) }}
              </div>
            </template>
          </template>
        </div>

        <div class="text-end fw-semibold pt-2 border-top">
          Total estimado: Q{{ totalEstimado.toFixed(2) }}
        </div>
        <p class="text-secondary small mb-0">
          El total es un estimado; el sistema vuelve a calcular todo al guardar.
        </p>
      </template>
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

.bloque-alumno {
  background: var(--bs-primary-bg-subtle);
  border: 1px solid var(--bs-primary-border-subtle);
}

.form-control:focus,
.form-select:focus {
  border-color: var(--bs-primary);
  box-shadow: 0 0 0 0.25rem rgba(var(--bs-primary-rgb), 0.15);
}
</style>
