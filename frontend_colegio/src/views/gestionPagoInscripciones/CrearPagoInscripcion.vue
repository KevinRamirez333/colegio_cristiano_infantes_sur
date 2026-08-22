<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import api from '@/services/api';
import ModalBase from '@/components/modales/ModalBase.vue';
import CampoAutocompletado from '@/components/camposInformacion/CampoAutocompletado.vue';
import { crearBuscadorListado } from '@/utils/buscadorListado';
import { cerrarModal } from '@/utils/modal';
import type {
  AlumnoDeEncargado,
  CicloOpcion,
  DatosNuevoPagoInscripcion,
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
  (e) => `${e.nombre} ${e.apellido}`,
);

function seleccionarEncargado(encargado: EncargadoOpcion) {
  textoEncargadoBuscado.value = obtenerTextoEncargado(encargado);
}

const alumnosDelEncargado = ref<AlumnoDeEncargado[]>([]);
const cargandoAlumnos = ref(false);
const fecha = ref(new Date().toISOString().slice(0, 10));
const idCicloElegido = ref<number | null>(null);
const lineas = ref<LineaDetalleFormulario[]>([{ id_alumno: '', id_grado: null }]);
const intentoGuardar = ref(false);

// Al elegir un encargado se cargan sus alumnos y se reinicia la tabla de líneas,
// porque las líneas ya armadas pertenecían a los alumnos del encargado anterior.
watch(idEncargadoElegido, async (id) => {
  alumnosDelEncargado.value = [];
  lineas.value = [{ id_alumno: '', id_grado: null }];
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

// Solo para mostrar un monto estimado por línea: el backend recalcula todo
// (incluyendo el descuento por pronto pago) al guardar.
const preciosEstimados = ref<PrecioInscripcionEstimado[]>([]);

watch(idCicloElegido, async (idCiclo) => {
  preciosEstimados.value = [];
  if (!idCiclo) return;

  try {
    const response = await api.get('/precios-inscripcion', { params: { id_ciclo: idCiclo } });
    preciosEstimados.value = response.data;
  } catch {
    preciosEstimados.value = [];
  }
});

function agregarLinea() {
  lineas.value.push({ id_alumno: '', id_grado: null });
}

function quitarLinea(indice: number) {
  lineas.value.splice(indice, 1);
  if (lineas.value.length === 0) {
    lineas.value.push({ id_alumno: '', id_grado: null });
  }
}

function montoEstimado(idGrado: number | null): number {
  if (!idGrado) return 0;
  const monto = preciosEstimados.value.find((p) => p.id_grado === idGrado)?.monto;
  return Number(monto ?? 0);
}

// Un alumno ya agregado a otra línea no puede volver a ofrecerse: no hay
// cantidad que fusionar, así que la única forma de evitar el duplicado es
// no dejarlo seleccionar de nuevo.
function alumnoYaUsado(idAlumno: string, indiceActual: number): boolean {
  return lineas.value.some((l, i) => i !== indiceActual && l.id_alumno === idAlumno);
}

const totalEstimado = computed(() => lineas.value.reduce((suma, l) => suma + montoEstimado(l.id_grado), 0));

const errorValidacion = computed(() => {
  if (!idEncargadoElegido.value) return 'Selecciona un encargado';
  if (!idCicloElegido.value) return 'Selecciona un ciclo escolar';
  if (!fecha.value) return 'La fecha es requerida';

  const lineasValidas = lineas.value.filter((l) => l.id_alumno && l.id_grado);
  if (lineasValidas.length === 0) return 'Agrega al menos una línea con alumno y grado';

  const alumnosVistos = new Set<string>();
  for (const linea of lineasValidas) {
    if (alumnosVistos.has(linea.id_alumno)) {
      return 'Ese alumno ya está agregado en el pago';
    }
    alumnosVistos.add(linea.id_alumno);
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
    }));

  emit('guardar', {
    id_encargado: idEncargadoElegido.value as number,
    id_ciclo: idCicloElegido.value as number,
    fecha: fecha.value,
    detalle,
  });
}

function cerrar() {
  cerrarModal('modalCrearPagoInscripcion');
}

// Limpia el formulario cada vez que se abre el modal, para que no arrastre datos
// del pago registrado en la apertura anterior. El ciclo se preselecciona con el
// ciclo activo (solo puede haber uno), aunque el cajero puede cambiarlo para
// registrar un pago anticipado de un ciclo que todavía no inicia.
function limpiarFormulario() {
  limpiarBusquedaEncargado();
  alumnosDelEncargado.value = [];
  fecha.value = new Date().toISOString().slice(0, 10);
  idCicloElegido.value = props.ciclos.find((c) => c.estado === 'activo')?.id_ciclo ?? null;
  lineas.value = [{ id_alumno: '', id_grado: null }];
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
    <div class="row">
      <div class="col-12 col-md-5 mb-3">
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
      <div class="col-12 col-md-4 mb-3">
        <label class="etiqueta-campo form-label">Ciclo Escolar <span class="text-danger">*</span></label>
        <select v-model.number="idCicloElegido" class="form-select">
          <option :value="null" disabled>Selecciona…</option>
          <option v-for="ciclo in ciclos" :key="ciclo.id_ciclo" :value="ciclo.id_ciclo">
            {{ ciclo.descripcion || ciclo.anio }} ({{ ciclo.estado === 'activo' ? 'Activo' : 'Próximo' }})
          </option>
        </select>
      </div>
      <div class="col-12 col-md-3 mb-3">
        <label class="etiqueta-campo form-label">Fecha <span class="text-danger">*</span></label>
        <input v-model="fecha" type="date" class="form-control" />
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
              <th class="text-end">Monto estimado</th>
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
                  <option v-for="grado in grados" :key="grado.id_grado" :value="grado.id_grado">
                    {{ grado.nombre }}
                  </option>
                </select>
              </td>
              <td class="text-end">Q{{ montoEstimado(linea.id_grado).toFixed(2) }}</td>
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
              <td colspan="2" class="text-end fw-semibold">Total estimado</td>
              <td class="text-end fw-semibold">Q{{ totalEstimado.toFixed(2) }}</td>
              <td></td>
            </tr>
          </tfoot>
        </table>
        <p class="text-secondary small mb-0">
          El monto final y el descuento por pronto pago los calcula el sistema al guardar.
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
</style>
