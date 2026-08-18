<script setup lang="ts">
import { onMounted, ref, watch } from 'vue';
import api from '@/services/api';
import permisosService from '@/services/permisos.service';
import AvisoExito from '@/components/alertas/AvisoExito.vue';
import AvisoError from '@/components/alertas/AvisoError.vue';
import BoletaAlumno from './BoletaAlumno.vue';
import type { DatosGuardarNotas, FilaBoleta, InscripcionParaCalificacion, NotaMateriaPlanilla } from './tipos';
import { TOTAL_BIMESTRES } from './constantes';
import { abrirModal } from '@/utils/modal';
import { crearBuscadorListado } from '@/utils/buscadorListado';

const bimestresDisponibles = Array.from({ length: TOTAL_BIMESTRES }, (_, i) => i + 1);

const inscripciones = ref<InscripcionParaCalificacion[]>([]);
const bimestre = ref<number | null>(null);

async function cargarInscripcionesActivas() {
  try {
    const response = await api.get('/inscripciones');
    inscripciones.value = (response.data as InscripcionParaCalificacion[]).filter((i) => i.estado === 'activo');
  } catch (err) {
    // Si falla, el buscador de alumno simplemente queda sin opciones.
  }
}

onMounted(() => {
  if (permisosService.puede('calificaciones', 'ver')) {
    cargarInscripcionesActivas();
  }
});

const {
  textoBuscado: textoAlumnoBuscado,
  idElegido: idInscripcionElegido,
  opcionesFiltradas: alumnosFiltrados,
} = crearBuscadorListado(inscripciones, (i) => i.id_inscripcion, (i) => i.alumno);

const planilla = ref<NotaMateriaPlanilla[]>([]);
const cargandoPlanilla = ref(false);
const guardando = ref(false);
const errorGuardado = ref<string | null>(null);
const advertenciaBimestreAnterior = ref<string | null>(null);
const refAvisoExito = ref<InstanceType<typeof AvisoExito> | null>(null);

async function cargarPlanilla(idInscripcion: number, bimestreElegido: number) {
  cargandoPlanilla.value = true;
  errorGuardado.value = null;
  try {
    const response = await api.get(`/calificaciones/inscripcion/${idInscripcion}/bimestre/${bimestreElegido}`);
    planilla.value = response.data;
  } catch (err: any) {
    errorGuardado.value = err.response?.data?.message ?? 'No se pudo cargar la planilla de notas';
    planilla.value = [];
  } finally {
    cargandoPlanilla.value = false;
  }
}

// Verificación previa solo para no hacer esperar al usuario hasta el POST: el backend
// igual valida esto mismo al guardar (ver CalificacionService.guardarNotas).
async function verificarBimestreAnterior(idInscripcion: number, bimestreElegido: number) {
  advertenciaBimestreAnterior.value = null;
  if (bimestreElegido <= 1) return;
  try {
    const response = await api.get(`/calificaciones/inscripcion/${idInscripcion}/bimestre/${bimestreElegido - 1}`);
    const filas: NotaMateriaPlanilla[] = response.data;
    if (filas.every((fila) => fila.nota === null)) {
      advertenciaBimestreAnterior.value = `El bimestre ${bimestreElegido - 1} no tiene notas registradas para este alumno`;
    }
  } catch {
    // Si falla la verificación previa, se deja pasar: el POST valida esto igual.
  }
}

watch([idInscripcionElegido, bimestre], ([idInscripcion, bimestreElegido]) => {
  if (idInscripcion && bimestreElegido) {
    cargarPlanilla(idInscripcion, bimestreElegido);
    verificarBimestreAnterior(idInscripcion, bimestreElegido);
  } else {
    planilla.value = [];
    advertenciaBimestreAnterior.value = null;
  }
});

async function guardarNotas() {
  if (!idInscripcionElegido.value || !bimestre.value) return;

  const notas = planilla.value
    .filter((fila) => typeof fila.nota === 'number' && !Number.isNaN(fila.nota))
    .map((fila) => ({ id_materia: fila.id_materia, nota: fila.nota as number }));

  if (notas.length === 0) {
    errorGuardado.value = 'Ingresa al menos una nota antes de guardar';
    return;
  }

  errorGuardado.value = null;
  guardando.value = true;
  try {
    const datos: DatosGuardarNotas = { id_inscripcion: idInscripcionElegido.value, bimestre: bimestre.value, notas };
    await api.post('/calificaciones', datos);
    refAvisoExito.value?.mostrar('Notas guardadas correctamente');
    await cargarPlanilla(idInscripcionElegido.value, bimestre.value);
  } catch (err: any) {
    errorGuardado.value = err.response?.data?.message ?? 'No se pudieron guardar las notas';
  } finally {
    guardando.value = false;
  }
}

const boletaFilas = ref<FilaBoleta[]>([]);
const cargandoBoleta = ref(false);
const errorBoleta = ref<string | null>(null);
const nombreAlumnoBoleta = ref<string | null>(null);

async function abrirBoleta() {
  if (!idInscripcionElegido.value) return;
  nombreAlumnoBoleta.value = textoAlumnoBuscado.value;
  abrirModal('modalBoletaAlumno');
  cargandoBoleta.value = true;
  errorBoleta.value = null;
  try {
    const response = await api.get(`/calificaciones/inscripcion/${idInscripcionElegido.value}`);
    boletaFilas.value = response.data;
  } catch (err: any) {
    errorBoleta.value = err.response?.data?.message ?? 'No se pudo cargar la boleta';
  } finally {
    cargandoBoleta.value = false;
  }
}
</script>

<template>
  <div class="pagina-calificaciones min-vh-100 bg-light">
    <AvisoExito ref="refAvisoExito" />

    <div class="container-fluid p-4">
      <div class="mb-4">
        <h1 class="fuente-marca fs-4 text-dark mb-1">Gestión de Calificaciones</h1>
        <p class="text-secondary mb-0">
          Elige un alumno y un bimestre para registrar o actualizar sus notas por materia.
        </p>
      </div>

      <div v-if="!permisosService.puede('calificaciones', 'ver')" class="alert alert-secondary">
        No tienes permiso para ver calificaciones.
      </div>

      <template v-else>
        <div class="row g-3 align-items-end mb-3">
          <div class="col-12 col-md-5">
            <label class="etiqueta-campo form-label">Alumno</label>
            <input
              v-model="textoAlumnoBuscado"
              list="listaAlumnosCalificaciones"
              type="text"
              class="form-control"
              placeholder="Escribe para buscar un alumno…"
              autocomplete="off"
            />
            <datalist id="listaAlumnosCalificaciones">
              <option v-for="inscripcion in alumnosFiltrados" :key="inscripcion.id_inscripcion" :value="inscripcion.alumno" />
            </datalist>
          </div>
          <div class="col-8 col-md-3">
            <label class="etiqueta-campo form-label">Bimestre</label>
            <select v-model.number="bimestre" class="form-select">
              <option :value="null" disabled>Selecciona…</option>
              <option v-for="b in bimestresDisponibles" :key="b" :value="b">Bimestre {{ b }}</option>
            </select>
          </div>
          <div class="col-4 col-md-4 text-md-end">
            <button
              type="button"
              class="btn btn-outline-secondary"
              :disabled="!idInscripcionElegido"
              @click="abrirBoleta"
            >
              <i class="bi bi-journal-text me-1"></i>Ver boleta completa
            </button>
          </div>
        </div>

        <div v-if="advertenciaBimestreAnterior" class="alert alert-warning d-flex align-items-center gap-2">
          <i class="bi bi-exclamation-triangle-fill" aria-hidden="true"></i>
          <span>{{ advertenciaBimestreAnterior }}</span>
        </div>

        <AvisoError :mensaje="errorGuardado" variante="pagina" />

        <div v-if="!idInscripcionElegido || !bimestre" class="text-center text-secondary py-5">
          Selecciona un alumno y un bimestre para ver su planilla de notas.
        </div>
        <div v-else-if="cargandoPlanilla" class="text-center text-secondary py-5">Cargando planilla…</div>
        <template v-else>
          <div class="table-responsive mb-3">
            <table class="table table-sm table-hover align-middle mb-0">
              <thead>
                <tr>
                  <th>Materia</th>
                  <th class="text-center" style="width: 140px">Nota</th>
                </tr>
              </thead>
              <tbody v-if="planilla.length === 0">
                <tr>
                  <td colspan="2" class="text-center text-secondary py-3">
                    Este alumno no tiene materias asignadas en su grado.
                  </td>
                </tr>
              </tbody>
              <tbody v-else>
                <tr v-for="fila in planilla" :key="fila.id_materia">
                  <td class="fw-semibold text-dark text-capitalize">{{ fila.materia }}</td>
                  <td class="text-center">
                    <input
                      v-model.number="fila.nota"
                      type="number"
                      min="0"
                      max="100"
                      step="0.01"
                      class="form-control form-control-sm text-center"
                      :disabled="!permisosService.puede('calificaciones', 'registrar') || guardando"
                    />
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div v-if="permisosService.puede('calificaciones', 'registrar')" class="text-end">
            <button
              type="button"
              class="btn btn-primary"
              :disabled="guardando || planilla.length === 0 || !!advertenciaBimestreAnterior"
              @click="guardarNotas"
            >
              {{ guardando ? 'Guardando…' : 'Guardar notas' }}
            </button>
          </div>
        </template>
      </template>
    </div>

    <BoletaAlumno
      :nombre-alumno="nombreAlumnoBoleta"
      :filas="boletaFilas"
      :cargando="cargandoBoleta"
      :error="errorBoleta"
    />
  </div>
</template>

<style scoped>
/* La paleta institucional (--bs-primary/--bs-dark/etc.) vive una sola vez en
   src/assets/tema.css (:root) y se hereda. */
.pagina-calificaciones {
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

.pagina-calificaciones .btn-primary {
  --bs-btn-bg: var(--bs-primary);
  --bs-btn-border-color: var(--bs-primary);
  --bs-btn-hover-bg: var(--bs-dark);
  --bs-btn-hover-border-color: var(--bs-dark);
}

.pagina-calificaciones .btn-outline-secondary {
  --bs-btn-color: var(--bs-dark);
  --bs-btn-hover-bg: var(--bs-dark);
  --bs-btn-hover-border-color: var(--bs-dark);
}

.pagina-calificaciones .form-control:focus,
.pagina-calificaciones .form-select:focus {
  border-color: var(--bs-primary);
  box-shadow: 0 0 0 0.25rem rgba(var(--bs-primary-rgb), 0.15);
}

.pagina-calificaciones thead th {
  background: var(--bs-dark);
  color: #fff;
  font-size: 0.74rem;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  border: none;
}
</style>
