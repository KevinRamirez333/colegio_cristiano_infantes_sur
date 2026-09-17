<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import api from '@/services/api';
import ModalBase from '@/components/modales/ModalBase.vue';
import CampoAutocompletado from '@/components/camposInformacion/CampoAutocompletado.vue';
import { cerrarModal } from '@/utils/modal';
import { crearBuscadorListado } from '@/utils/buscadorListado';
import { capitalizarTexto } from '@/utils/capitalizarTexto';
import { etiquetaGrado, ordenarGrados } from '@/views/gestionCalificaciones/ordenGrados';
import type {
  AlumnoCatalogoReporte,
  FiltrosReporteCalificaciones,
  GradoDelUsuarioReporte,
  SeccionCatalogoReporte,
} from './tipos';

const props = withDefaults(
  defineProps<{
    catalogoAlumnos: AlumnoCatalogoReporte[];
    gradosDelUsuario: GradoDelUsuarioReporte[];
    seccionesCatalogo: SeccionCatalogoReporte[];
    guardando?: boolean;
    error?: string | null;
  }>(),
  {
    guardando: false,
    error: null,
  },
);

const emit = defineEmits<{
  generar: [filtros: FiltrosReporteCalificaciones];
}>();

// Switch "¿Buscar por grado y sección?": apagado (por defecto) busca un alumno puntual
// con el listado flotante; encendido pide grado+sección y arma la tabla de todo el curso.
const porGrado = ref(false);

// ===== Modo "por estudiante": buscador flotante (mismo componente que usa Gestión de
// Calificaciones para elegir alumno, ver GestionCalificacion.vue) =====
function textoOpcionAlumno(alumno: AlumnoCatalogoReporte): string {
  return `${alumno.alumno} — ${capitalizarTexto(alumno.grado)} "${alumno.seccion}"`;
}

const {
  textoBuscado: textoAlumnoBuscado,
  idElegido: idInscripcionElegido,
  opcionesFiltradas: alumnosFiltrados,
  obtenerTexto: obtenerTextoAlumno,
  limpiar: limpiarBusquedaAlumno,
} = crearBuscadorListado(
  computed(() => props.catalogoAlumnos),
  (a) => a.id_inscripcion,
  textoOpcionAlumno,
);

function seleccionarAlumno(alumno: AlumnoCatalogoReporte) {
  textoAlumnoBuscado.value = obtenerTextoAlumno(alumno);
}

// ===== Modo "por grado": mismo selector grado→sección que Gestión de Calificaciones =====
const gradosUnicos = computed(() => {
  const vistos = new Map<number, GradoDelUsuarioReporte>();
  for (const opcion of props.gradosDelUsuario) {
    if (!vistos.has(opcion.id_grado)) {
      vistos.set(opcion.id_grado, opcion);
    }
  }
  return ordenarGrados(Array.from(vistos.values()));
});

const {
  textoBuscado: textoGradoBuscado,
  idElegido: idGradoElegido,
  opcionesFiltradas: gradosFiltrados,
  obtenerTexto: obtenerTextoGrado,
  limpiar: limpiarBusquedaGrado,
} = crearBuscadorListado(gradosUnicos, (g) => g.id_grado, etiquetaGrado);

function seleccionarGrado(grado: GradoDelUsuarioReporte) {
  textoGradoBuscado.value = obtenerTextoGrado(grado);
}

interface SeccionDisponible {
  id_seccion: number;
  seccion: string;
}

const idSeccionElegida = ref<number | null>(null);

const seccionesDisponibles = computed<SeccionDisponible[]>(() => {
  if (!idGradoElegido.value) {
    return [];
  }
  const entradas = props.gradosDelUsuario.filter((g) => g.id_grado === idGradoElegido.value);
  const restringidas = entradas.filter(
    (g): g is GradoDelUsuarioReporte & { id_seccion: number; seccion: string } => g.id_seccion != null,
  );
  if (restringidas.length > 0) {
    const vistas = new Map<number, SeccionDisponible>();
    for (const entrada of restringidas) {
      vistas.set(entrada.id_seccion, { id_seccion: entrada.id_seccion, seccion: entrada.seccion });
    }
    return Array.from(vistas.values());
  }
  return props.seccionesCatalogo
    .filter((s) => s.id_grado === idGradoElegido.value && s.estado === 'activo')
    .map((s) => ({ id_seccion: s.id_seccion, seccion: s.nombre }));
});

watch(idGradoElegido, (idGrado) => {
  idSeccionElegida.value = null;
  if (idGrado && seccionesDisponibles.value.length === 1) {
    idSeccionElegida.value = seccionesDisponibles.value[0]!.id_seccion;
  }
});

// Bimestres que ya tienen alguna nota registrada en esa sección: el select de bimestre
// solo ofrece esos (más "Todos"), para no dejar elegir un bimestre que todavía está vacío
// en todo el curso.
const bimestresDisponibles = ref<number[]>([]);
const cargandoBimestres = ref(false);
const bimestreElegido = ref<number | null>(null);

async function cargarBimestresDisponibles(idGrado: number, idSeccion: number) {
  cargandoBimestres.value = true;
  try {
    const response = await api.get('/calificaciones/reportes/grado/bimestres', {
      params: { idGrado, idSeccion },
    });
    bimestresDisponibles.value = response.data;
  } catch {
    bimestresDisponibles.value = [];
  } finally {
    cargandoBimestres.value = false;
  }
}

watch([idGradoElegido, idSeccionElegida], ([idGrado, idSeccion]) => {
  bimestreElegido.value = null;
  bimestresDisponibles.value = [];
  if (idGrado && idSeccion) {
    cargarBimestresDisponibles(idGrado, idSeccion);
  }
});

const errorValidacion = computed(() => {
  if (porGrado.value) {
    if (!idGradoElegido.value) return 'Selecciona un grado';
    if (!idSeccionElegida.value) return 'Selecciona una sección';
    return null;
  }
  if (!idInscripcionElegido.value) return 'Busca y selecciona un alumno';
  return null;
});

const intentoGuardar = ref(false);
const mensajeError = computed(() => props.error ?? (intentoGuardar.value ? errorValidacion.value : null));

function guardar() {
  intentoGuardar.value = true;
  if (errorValidacion.value) return;

  if (porGrado.value) {
    emit('generar', {
      modo: 'grado',
      idGrado: idGradoElegido.value as number,
      idSeccion: idSeccionElegida.value as number,
      bimestre: bimestreElegido.value,
    });
  } else {
    emit('generar', { modo: 'estudiante', idInscripcion: idInscripcionElegido.value as number });
  }
}

function cerrar() {
  cerrarModal('modalReporteCalificaciones');
}

function limpiarFormulario() {
  porGrado.value = false;
  limpiarBusquedaAlumno();
  limpiarBusquedaGrado();
  idSeccionElegida.value = null;
  bimestreElegido.value = null;
  bimestresDisponibles.value = [];
  intentoGuardar.value = false;
}

let elementoModal: HTMLElement | null = null;
onMounted(() => {
  elementoModal = document.getElementById('modalReporteCalificaciones');
  elementoModal?.addEventListener('show.bs.modal', limpiarFormulario);
});
onUnmounted(() => {
  elementoModal?.removeEventListener('show.bs.modal', limpiarFormulario);
});

defineExpose({ cerrar });
</script>

<template>
  <ModalBase
    id="modalReporteCalificaciones"
    icono="bi-file-earmark-pdf"
    titulo="Reporte de Calificaciones"
    texto-guardar="Generar Reporte"
    texto-guardando="Generando…"
    :error="mensajeError"
    :guardando="guardando"
    @guardar="guardar"
  >
    <div class="form-check form-switch mb-3">
      <input id="switchPorGrado" v-model="porGrado" class="form-check-input" type="checkbox" role="switch" />
      <label class="form-check-label small" for="switchPorGrado">¿Buscar por grado y sección?</label>
    </div>

    <template v-if="!porGrado">
      <div class="mb-2">
        <label class="etiqueta-campo form-label">Alumno <span class="text-danger">*</span></label>
        <CampoAutocompletado
          v-model="textoAlumnoBuscado"
          :opciones="alumnosFiltrados"
          :obtener-texto="obtenerTextoAlumno"
          placeholder="Escribe para buscar un alumno…"
          ancho-maximo="100%"
          @seleccionar="seleccionarAlumno"
        />
      </div>
    </template>

    <template v-else>
      <div class="row g-2 mb-2">
        <div class="col-12 col-md-7">
          <label class="etiqueta-campo form-label">Grado <span class="text-danger">*</span></label>
          <CampoAutocompletado
            v-if="gradosUnicos.length > 1"
            v-model="textoGradoBuscado"
            :opciones="gradosFiltrados"
            :obtener-texto="obtenerTextoGrado"
            placeholder="Escribe para buscar un grado…"
            ancho-maximo="100%"
            @seleccionar="seleccionarGrado"
          />
          <p v-else-if="gradosUnicos.length === 1" class="form-control-plaintext fw-semibold text-dark mb-0">
            {{ etiquetaGrado(gradosUnicos[0]!) }}
          </p>
          <p v-else class="form-control-plaintext text-secondary mb-0">No tienes grados asignados.</p>
        </div>
        <div class="col-12 col-md-5">
          <label class="etiqueta-campo form-label">Sección <span class="text-danger">*</span></label>
          <select
            v-if="seccionesDisponibles.length > 1"
            v-model.number="idSeccionElegida"
            class="form-select"
            :disabled="!idGradoElegido"
          >
            <option :value="null" disabled>Selecciona…</option>
            <option v-for="seccion in seccionesDisponibles" :key="seccion.id_seccion" :value="seccion.id_seccion">
              {{ seccion.seccion }}
            </option>
          </select>
          <p v-else-if="seccionesDisponibles.length === 1" class="form-control-plaintext fw-semibold text-dark mb-0">
            {{ seccionesDisponibles[0]!.seccion }}
          </p>
          <p v-else class="form-control-plaintext text-secondary mb-0">—</p>
        </div>
      </div>

      <div class="mb-2">
        <label class="etiqueta-campo form-label">Bimestre</label>
        <select v-model="bimestreElegido" class="form-select" :disabled="!idSeccionElegida || cargandoBimestres">
          <option :value="null">Todos los bimestres registrados (promedio)</option>
          <option v-for="b in bimestresDisponibles" :key="b" :value="b">Solo Bimestre {{ b }}</option>
        </select>
        <p v-if="idSeccionElegida && !cargandoBimestres && bimestresDisponibles.length === 0" class="form-text">
          Esta sección todavía no tiene notas registradas.
        </p>
      </div>
    </template>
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
