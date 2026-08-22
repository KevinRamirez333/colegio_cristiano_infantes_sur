<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import api from '@/services/api';
import ModalBase from '@/components/modales/ModalBase.vue';
import CampoAutocompletado from '@/components/camposInformacion/CampoAutocompletado.vue';
import { crearBuscadorListado } from '@/utils/buscadorListado';
import { cerrarModal } from '@/utils/modal';
import { fechaLocalHoy } from '@/utils/fechaLocal';
import type {
  AlumnoDeEncargado,
  CicloOpcion,
  DatosNuevoPagoInscripcion,
  DescuentoProntoPagoInscripcion,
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
const fecha = ref(fechaLocalHoy());
const idCicloElegido = ref<number | null>(null);
function lineaVacia(): LineaDetalleFormulario {
  return { id_alumno: '', id_grado: null, descuentoAdicional: 0, motivoDescuento: '' };
}

const lineas = ref<LineaDetalleFormulario[]>([lineaVacia()]);
const intentoGuardar = ref(false);

// Al elegir un encargado se cargan sus alumnos y se reinicia la tabla de líneas,
// porque las líneas ya armadas pertenecían a los alumnos del encargado anterior.
watch(idEncargadoElegido, async (id) => {
  alumnosDelEncargado.value = [];
  lineas.value = [lineaVacia()];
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

// true si, con la fecha actualmente elegida, aplicaría el descuento por pronto
// pago configurado para el ciclo (misma comparación que hace el backend).
function aplicaDescuentoProntoPago(): boolean {
  const limite = descuentoCiclo.value?.fecha_limite;
  return !!limite && !!fecha.value && fecha.value <= limite;
}

function descuentoProntoPagoEstimado(): number {
  return aplicaDescuentoProntoPago() ? Number(descuentoCiclo.value?.monto_descuento ?? 0) : 0;
}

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

// Un alumno ya agregado a otra línea no puede volver a ofrecerse: no hay
// cantidad que fusionar, así que la única forma de evitar el duplicado es
// no dejarlo seleccionar de nuevo.
function alumnoYaUsado(idAlumno: string, indiceActual: number): boolean {
  return lineas.value.some((l, i) => i !== indiceActual && l.id_alumno === idAlumno);
}

function subtotalEstimado(linea: LineaDetalleFormulario): number {
  const monto = montoEstimado(linea.id_grado) - descuentoProntoPagoEstimado() - Number(linea.descuentoAdicional || 0);
  return Math.max(0, monto);
}

const totalEstimado = computed(() => lineas.value.reduce((suma, l) => suma + subtotalEstimado(l), 0));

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
  fecha.value = fechaLocalHoy();
  idCicloElegido.value = props.ciclos.find((c) => c.estado === 'activo')?.id_ciclo ?? null;
  lineas.value = [lineaVacia()];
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
              <th class="text-end">Monto</th>
              <th class="text-end">Desc. pronto pago</th>
              <th style="width: 130px" class="text-end">Desc. adicional (Q)</th>
              <th style="width: 160px">Motivo del descuento adicional</th>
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
                    v-for="grado in grados"
                    :key="grado.id_grado"
                    :value="grado.id_grado"
                    :disabled="precioInactivo(grado.id_grado)"
                  >
                    {{ grado.nombre }}{{ precioInactivo(grado.id_grado) ? ' (precio inactivo)' : '' }}
                  </option>
                </select>
              </td>
              <td class="text-end">Q{{ montoEstimado(linea.id_grado).toFixed(2) }}</td>
              <td class="text-end">
                <span v-if="descuentoProntoPagoEstimado() > 0" class="text-success">
                  -Q{{ descuentoProntoPagoEstimado().toFixed(2) }}
                </span>
                <span v-else class="text-secondary">—</span>
              </td>
              <td>
                <input
                  v-model.number="linea.descuentoAdicional"
                  type="number"
                  min="0"
                  step="0.01"
                  class="form-control form-control-sm text-end"
                />
              </td>
              <td>
                <input
                  v-model="linea.motivoDescuento"
                  type="text"
                  class="form-control form-control-sm"
                  placeholder="Ej. hermanos"
                  :required="Number(linea.descuentoAdicional || 0) > 0"
                />
              </td>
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
              <td colspan="6" class="text-end fw-semibold">Total estimado</td>
              <td class="text-end fw-semibold">Q{{ totalEstimado.toFixed(2) }}</td>
              <td></td>
            </tr>
          </tfoot>
        </table>
        <p class="text-secondary small mb-0">
          El total es un estimado con la fecha y los descuentos indicados; el sistema vuelve a
          calcular todo al guardar.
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
