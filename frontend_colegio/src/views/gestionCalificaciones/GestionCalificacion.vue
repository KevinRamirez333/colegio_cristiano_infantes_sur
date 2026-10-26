<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import api from '@/services/api';
import permisosService from '@/services/permisos.service';
import AvisoExito from '@/components/alertas/AvisoExito.vue';
import AvisoError from '@/components/alertas/AvisoError.vue';
import CampoAutocompletado from '@/components/camposInformacion/CampoAutocompletado.vue';
import EvitarAutoCompletado from '@/components/camposInformacion/EvitarAutoCompletado.vue';
import ModalMotivosPorCambio from '@/components/modales/ModalMotivosPorCambio.vue';
import type { CambioPorJustificar } from '@/components/modales/tiposModales';
import BoletaAlumno from './BoletaAlumno.vue';
import ModalReporteCalificaciones from '../gestionReportes/reportesAcademicos/reportesCalificaciones/ModalReporteCalificaciones.vue';
import type {
  AlumnoDeGrado,
  DatosGuardarNotas,
  FilaBoleta,
  GradoDelUsuario,
  NotaMateriaPlanilla,
  SeccionCatalogo,
} from './tipos';
import type {
  AlumnoCatalogoReporte,
  FiltrosReporteCalificaciones,
} from '../gestionReportes/reportesAcademicos/reportesCalificaciones/tipos';
import { TOTAL_BIMESTRES } from './constantes';
import { abrirModal } from '@/utils/modal';
import { crearBuscadorListado } from '@/utils/buscadorListado';
import { capitalizarTexto } from '@/utils/capitalizarTexto';
import { etiquetaGrado, ordenarGrados } from '@/utils/ordenGrados';
import { descargarBlob, extraerNombreArchivo, obtenerMensajeErrorDeBlob } from '@/utils/descargaBlob';

const bimestresDisponibles = Array.from({ length: TOTAL_BIMESTRES }, (_, i) => i + 1);

// Catálogo crudo de GET /calificaciones/mis-grados: para ADMINISTRADOR, una fila por
// grado activo sin sección (sin restricción). Para catedrático, una fila por cada
// combinación grado+sección de sus asignaciones activas del ciclo.
const gradosDelUsuario = ref<GradoDelUsuario[]>([]);
const cargandoGrados = ref(false);
const errorGrados = ref<string | null>(null);

// Catálogo de secciones activas de todo el colegio: solo se usa para ADMINISTRADOR (cuyas
// filas en gradosDelUsuario no traen sección) para poblar el selector de Sección.
const seccionesCatalogo = ref<SeccionCatalogo[]>([]);

const idSeccionElegida = ref<number | null>(null);
const bimestre = ref<number | null>(null);

// Grados distintos (deduplicados por id_grado), ya en el orden de ordenGrados.ts.
const gradosUnicos = computed(() => {
  const vistos = new Map<number, GradoDelUsuario>();
  for (const opcion of gradosDelUsuario.value) {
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

function seleccionarGrado(grado: GradoDelUsuario) {
  textoGradoBuscado.value = obtenerTextoGrado(grado);
}

interface SeccionDisponible {
  id_grado_seccion: number;
  seccion: string;
}

// Secciones del grado elegido: si el usuario tiene restricción (catedrático, sus filas
// en gradosDelUsuario sí traen id_grado_seccion), solo las de sus propias asignaciones
// ahí; si no (ADMINISTRADOR), todas las secciones activas del catálogo general.
const seccionesDisponibles = computed<SeccionDisponible[]>(() => {
  if (!idGradoElegido.value) {
    return [];
  }
  const entradas = gradosDelUsuario.value.filter((g) => g.id_grado === idGradoElegido.value);
  const restringidas = entradas.filter((g): g is GradoDelUsuario & { id_grado_seccion: number; seccion: string } =>
    g.id_grado_seccion != null,
  );
  if (restringidas.length > 0) {
    const vistas = new Map<number, SeccionDisponible>();
    for (const entrada of restringidas) {
      vistas.set(entrada.id_grado_seccion, { id_grado_seccion: entrada.id_grado_seccion, seccion: entrada.seccion });
    }
    return Array.from(vistas.values());
  }
  return seccionesCatalogo.value
    .filter((s) => s.id_grado === idGradoElegido.value && s.estado === 'activo')
    .map((s) => ({ id_grado_seccion: s.id_grado_seccion, seccion: s.nombre }));
});

async function cargarGradosDelUsuario() {
  cargandoGrados.value = true;
  errorGrados.value = null;
  try {
    const response = await api.get('/calificaciones/mis-grados');
    gradosDelUsuario.value = response.data;
    // Si solo tiene un grado, se salta ese selector y se pasa directo a Sección. Se
    // asigna vía el texto (no idGradoElegido directo) para que el buscador quede en
    // sync con lo que muestra el input, igual que seleccionarGrado().
    if (gradosUnicos.value.length === 1) {
      seleccionarGrado(gradosUnicos.value[0]!);
    }
  } catch (err: any) {
    errorGrados.value = err.response?.data?.message ?? 'No se pudieron cargar tus grados asignados';
  } finally {
    cargandoGrados.value = false;
  }
}

// Este catálogo no es el listado plano de /secciones (el catálogo de nombres "A"/"B"/"C"):
// es la combinación grado+sección del ciclo activo (grado_seccion), la única forma de
// saber qué secciones ofrece CADA grado este ciclo. Por eso se pide a /asignacion-secciones
// y no a /secciones.
async function obtenerIdCicloActivo(): Promise<number | null> {
  try {
    const response = await api.get('/ciclo-escolar');
    return response.data.find((c: any) => c.estado === 'activo')?.id_ciclo ?? null;
  } catch {
    return null;
  }
}

async function cargarSeccionesCatalogo() {
  try {
    const idCiclo = await obtenerIdCicloActivo();
    if (!idCiclo) {
      seccionesCatalogo.value = [];
      return;
    }
    const response = await api.get('/asignacion-secciones', { params: { id_ciclo: idCiclo } });
    seccionesCatalogo.value = response.data.map((gs: any) => ({
      id_grado_seccion: gs.id_grado_seccion,
      id_grado: gs.id_grado,
      nombre: gs.seccion,
      estado: gs.estado,
    }));
  } catch (err) {
    // Si falla, el selector de Sección para ADMINISTRADOR simplemente queda sin
    // opciones (los catedráticos no dependen de este catálogo).
  }
}

// Catálogo del buscador flotante del reporte "por estudiante" (modo sin grado/sección):
// solo hace falta cargarlo si el usuario tiene ese permiso en particular.
const catalogoAlumnosReporte = ref<AlumnoCatalogoReporte[]>([]);
async function cargarCatalogoAlumnosReporte() {
  try {
    const response = await api.get('/calificaciones/reportes/alumnos');
    catalogoAlumnosReporte.value = response.data;
  } catch {
    catalogoAlumnosReporte.value = [];
  }
}

onMounted(() => {
  if (permisosService.puede('calificaciones', 'ver')) {
    cargarGradosDelUsuario();
    cargarSeccionesCatalogo();
  }
  if (permisosService.puede('calificaciones', 'reporte-boleta')) {
    cargarCatalogoAlumnosReporte();
  }
});

// Al cambiar de grado, la sección elegida ya no aplica; si el grado nuevo solo tiene una
// sección disponible, se salta también ese selector.
watch(idGradoElegido, (idGrado) => {
  idSeccionElegida.value = null;
  if (idGrado && seccionesDisponibles.value.length === 1) {
    idSeccionElegida.value = seccionesDisponibles.value[0]!.id_grado_seccion;
  }
});

const alumnosDelGrado = ref<AlumnoDeGrado[]>([]);
const cargandoAlumnos = ref(false);

async function cargarAlumnosDelGrado(idGrado: number, idGradoSeccion: number) {
  cargandoAlumnos.value = true;
  errorGrados.value = null;
  try {
    const response = await api.get(`/calificaciones/grado/${idGrado}/alumnos?idGradoSeccion=${idGradoSeccion}`);
    alumnosDelGrado.value = response.data;
  } catch (err: any) {
    errorGrados.value = err.response?.data?.message ?? 'No se pudo cargar el listado de alumnos';
    alumnosDelGrado.value = [];
  } finally {
    cargandoAlumnos.value = false;
  }
}

const {
  textoBuscado: textoAlumnoBuscado,
  idElegido: idInscripcionElegido,
  opcionesFiltradas: alumnosFiltrados,
  obtenerTexto: obtenerTextoAlumno,
  limpiar: limpiarBusquedaAlumno,
} = crearBuscadorListado(alumnosDelGrado, (a) => a.id_inscripcion, (a) => `${a.alumno} (${a.seccion})`);

// El <datalist> nativo solo muestra opciones al escribir; este listado deja ver de una
// vez el listado de alumnos de la sección (alumnosFiltrados ya trae, sin texto escrito,
// las primeras 20 del catálogo tal cual — ver utils/buscadorListado.ts), y permite elegir
// con un clic en vez de tener que escribir el nombre completo.
function seleccionarAlumno(alumno: AlumnoDeGrado) {
  textoAlumnoBuscado.value = obtenerTextoAlumno(alumno);
}

// Al cambiar de grado o de sección, el alumno elegido ya no aplica (pertenece a la
// combinación anterior).
watch([idGradoElegido, idSeccionElegida], ([idGrado, idSeccion]) => {
  limpiarBusquedaAlumno();
  alumnosDelGrado.value = [];
  if (idGrado && idSeccion) {
    cargarAlumnosDelGrado(idGrado, idSeccion);
  }
});

const planilla = ref<NotaMateriaPlanilla[]>([]);
const cargandoPlanilla = ref(false);
const guardando = ref(false);
const errorGuardado = ref<string | null>(null);
const advertenciaBimestreAnterior = ref<string | null>(null);
const refAvisoExito = ref<InstanceType<typeof AvisoExito> | null>(null);
const refModalMotivosCambio = ref<InstanceType<typeof ModalMotivosPorCambio> | null>(null);

// "planilla" es el listado de materias del alumno con su nota en el bimestre elegido.
// notasGuardadas conserva esas notas tal como están en la BD al cargarla (null = aún sin
// capturar), para distinguir una primera captura de una modificación.
const notasGuardadas = ref(new Map<number, number | null>());

// Notas que ya existían y que el usuario cambió: estas exigen un motivo cada una.
const notasModificadas = computed(() =>
  planilla.value.filter((fila) => {
    const notaGuardada = notasGuardadas.value.get(fila.id_materia);
    return typeof fila.nota === 'number' && notaGuardada != null && fila.nota !== notaGuardada;
  }),
);

// Notas capturadas por primera vez: se guardan sin motivo.
const notasNuevas = computed(() =>
  planilla.value.filter((fila) => typeof fila.nota === 'number' && notasGuardadas.value.get(fila.id_materia) == null),
);

const hayNotasPorGuardar = computed(() => notasModificadas.value.length > 0 || notasNuevas.value.length > 0);

const cambiosPorJustificar = computed<CambioPorJustificar[]>(() =>
  notasModificadas.value.map((fila) => ({
    clave: fila.id_materia,
    titulo: fila.materia,
    valorAnterior: notasGuardadas.value.get(fila.id_materia) as number,
    valorNuevo: fila.nota as number,
  })),
);

const contextoCambios = computed(() => `${textoAlumnoBuscado.value} - Bimestre ${bimestre.value}`);

async function cargarPlanilla(idInscripcion: number, bimestreElegido: number) {
  cargandoPlanilla.value = true;
  errorGuardado.value = null;
  try {
    const response = await api.get(`/calificaciones/inscripcion/${idInscripcion}/bimestre/${bimestreElegido}`);
    planilla.value = response.data;
    notasGuardadas.value = new Map(planilla.value.map((fila) => [fila.id_materia, fila.nota]));
  } catch (err: any) {
    errorGuardado.value = err.response?.data?.message ?? 'No se pudo cargar la planilla de notas';
    planilla.value = [];
  } finally {
    cargandoPlanilla.value = false;
  }
}

// Verificación previa solo para no hacer esperar al usuario hasta el POST: el backend
// igual valida esto mismo al guardar (ver CalificacionService.guardarNotas), y ahí el
// chequeo mira TODAS las materias del alumno, no solo las del catedrático logueado. Por
// eso se consulta la boleta (sin filtrar por asignación) en vez de la planilla del
// bimestre anterior — la planilla ahora sí viene acotada a las materias del usuario, y
// usarla aquí daría falsos positivos si otro catedrático ya cargó el bimestre anterior.
async function verificarBimestreAnterior(idInscripcion: number, bimestreElegido: number) {
  advertenciaBimestreAnterior.value = null;
  if (bimestreElegido <= 1) return;
  try {
    const response = await api.get(`/calificaciones/inscripcion/${idInscripcion}`);
    const filas: FilaBoleta[] = response.data;
    const tieneNotasBimestreAnterior = filas.some(
      (fila) => fila.bimestre === bimestreElegido - 1 && fila.nota !== null,
    );
    if (!tieneNotasBimestreAnterior) {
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

// Si hay notas modificadas se piden los motivos en el modal; si solo hay notas nuevas
// (primera captura) se guardan directo.
function pedirGuardadoDeNotas() {
  if (cambiosPorJustificar.value.length > 0) {
    errorGuardado.value = null;
    abrirModal('modalMotivosCambioNotas');
    return;
  }
  guardarNotas({});
}

async function guardarNotas(motivosPorMateria: Record<string, string>) {
  if (!idInscripcionElegido.value || !bimestre.value) return;

  const notas = planilla.value
    .filter((fila) => typeof fila.nota === 'number' && !Number.isNaN(fila.nota))
    .map((fila) => {
      const motivo = motivosPorMateria[String(fila.id_materia)];
      return { id_materia: fila.id_materia, nota: fila.nota as number, ...(motivo ? { motivo } : {}) };
    });

  if (notas.length === 0) {
    errorGuardado.value = 'Ingresa al menos una nota antes de guardar';
    return;
  }

  errorGuardado.value = null;
  guardando.value = true;
  try {
    const datos: DatosGuardarNotas = { id_inscripcion: idInscripcionElegido.value, bimestre: bimestre.value, notas };
    await api.post('/calificaciones', datos);
    refModalMotivosCambio.value?.cerrar();
    refAvisoExito.value?.mostrar('Notas guardadas correctamente');
    await cargarPlanilla(idInscripcionElegido.value, bimestre.value);
  } catch (err: any) {
    errorGuardado.value = err.response?.data?.message ?? 'No se pudieron guardar las notas';
  } finally {
    guardando.value = false;
  }
}

// Mismo patrón "readonly hasta el primer focus" que CampoBusquedaTabla.vue: arranca en
// solo lectura y se habilita al enfocar, para no darle a Chrome un campo editable de
// entrada que pueda auto-rellenar. Es por fila (Set de id_materia), no un solo booleano,
// porque cada input de nota es independiente.
const materiasConFoco = ref(new Set<number>());

function alEnfocarNota(idMateria: number) {
  materiasConFoco.value.add(idMateria);
}

function alQuitarFocoNota(idMateria: number) {
  materiasConFoco.value.delete(idMateria);
}

// type="text" (no "number") a propósito: el <input type="number"> del navegador deja
// escribir texto momentáneamente inválido (ej. "1-1000") sin que min/max/step ni el
// evento input lo bloqueen de forma confiable, porque el navegador es quien decide
// cuándo sanea ese valor. Con type="text" controlamos nosotros el texto crudo en cada
// tecla contra la regex de abajo y revertimos si no cumple, sin depender del navegador.
// Solo enteros a propósito (sin punto decimal): el promedio que se ve en la boleta sí
// puede salir con decimales (es un cálculo sobre varias notas enteras), pero la nota que
// se captura por bimestre no — evita ambigüedad de a cuántos decimales redondear al
// capturar.
function actualizarNota(fila: NotaMateriaPlanilla, evento: Event) {
  const input = evento.target as HTMLInputElement;
  const texto = input.value;

  if (texto === '') {
    fila.nota = null;
    return;
  }

  if (!/^\d{0,3}$/.test(texto)) {
    input.value = fila.nota !== null ? String(fila.nota) : '';
    return;
  }

  const valor = Number(texto);
  if (Number.isNaN(valor)) {
    fila.nota = null;
    return;
  }

  if (valor > 100) {
    input.value = '100';
    fila.nota = 100;
    return;
  }

  fila.nota = valor;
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

const refModalReporteCalificaciones = ref<InstanceType<typeof ModalReporteCalificaciones> | null>(null);
const generandoReporte = ref(false);
const errorReporte = ref<string | null>(null);

async function generarReporteCalificaciones(filtros: FiltrosReporteCalificaciones) {
  errorReporte.value = null;
  generandoReporte.value = true;

  try {
    // Se manda la fecha/hora del navegador del usuario (no la del servidor) para
    // que el PDF muestre "Generado el" con la hora local de quien lo pidió.
    const fechaGeneracion = new Date().toLocaleString();

    const response =
      filtros.modo === 'estudiante'
        ? await api.get('/calificaciones/reportes/boleta', {
            params: { idInscripcion: filtros.idInscripcion, fechaGeneracion },
            responseType: 'blob',
          })
        : await api.get('/calificaciones/reportes/grado', {
            params: {
              idGradoSeccion: filtros.idGradoSeccion,
              bimestre: filtros.bimestre ?? undefined,
              fechaGeneracion,
            },
            responseType: 'blob',
          });

    const nombreArchivo =
      extraerNombreArchivo(response.headers['content-disposition']) ??
      (filtros.modo === 'estudiante' ? 'boleta-calificaciones.pdf' : 'reporte-calificaciones.pdf');

    descargarBlob(new Blob([response.data], { type: 'application/pdf' }), nombreArchivo);
    refModalReporteCalificaciones.value?.cerrar();
  } catch (err) {
    errorReporte.value = await obtenerMensajeErrorDeBlob(err, 'No se pudo generar el reporte');
  } finally {
    generandoReporte.value = false;
  }
}
</script>

<template>
  <div class="pagina-calificaciones min-vh-100 bg-light">
    <EvitarAutoCompletado />
    <AvisoExito ref="refAvisoExito" />

    <div class="container-fluid p-4">
      <div class="mb-4 d-flex flex-wrap justify-content-between align-items-start gap-2">
        <div>
          <h1 class="fuente-marca fs-4 text-dark mb-1">Gestión de Calificaciones</h1>
          <p class="text-secondary mb-0">
            Elige un alumno y un bimestre para registrar o actualizar sus notas por materia.
          </p>
        </div>
        <button
          v-if="permisosService.puede('calificaciones', 'reporte-boleta') || permisosService.puede('calificaciones', 'reporte-grado')"
          type="button"
          class="btn btn-outline-primary shrink-0"
          @click="abrirModal('modalReporteCalificaciones')"
        >
          <i class="bi bi-file-earmark-pdf me-1"></i>Generar Reporte
        </button>
      </div>

      <div v-if="!permisosService.puede('calificaciones', 'ver')" class="alert alert-secondary">
        No tienes permiso para ver calificaciones.
      </div>

      <template v-else-if="cargandoGrados">
        <div class="text-center text-secondary py-5">Cargando tus grados…</div>
      </template>

      <template v-else-if="gradosDelUsuario.length === 0">
        <AvisoError v-if="errorGrados" :mensaje="errorGrados" variante="pagina" />
        <div v-else class="alert alert-secondary">No tienes grados asignados en el ciclo activo.</div>
      </template>

      <template v-else>
        <div class="row g-3 align-items-end mb-3">
          <div class="col-6 col-md-3">
            <label class="etiqueta-campo form-label">Grado</label>
            <CampoAutocompletado
              v-if="gradosUnicos.length > 1"
              v-model="textoGradoBuscado"
              :opciones="gradosFiltrados"
              :obtener-texto="obtenerTextoGrado"
              placeholder="Escribe para buscar un grado…"
              ancho-maximo="100%"
              @seleccionar="seleccionarGrado"
            />
            <p v-else class="form-control-plaintext fw-semibold text-dark mb-0">
              {{ etiquetaGrado(gradosUnicos[0]!) }}
            </p>
          </div>
          <div class="col-6 col-md-2">
            <label class="etiqueta-campo form-label">Sección</label>
            <select
              v-if="seccionesDisponibles.length > 1"
              v-model.number="idSeccionElegida"
              class="form-select"
              :disabled="!idGradoElegido"
            >
              <option :value="null" disabled>Selecciona…</option>
              <option v-for="seccion in seccionesDisponibles" :key="seccion.id_grado_seccion" :value="seccion.id_grado_seccion">
                {{ seccion.seccion }}
              </option>
            </select>
            <p v-else-if="seccionesDisponibles.length === 1" class="form-control-plaintext fw-semibold text-dark mb-0">
              {{ seccionesDisponibles[0]!.seccion }}
            </p>
            <p v-else class="form-control-plaintext text-secondary mb-0">—</p>
          </div>
          <div class="col-12 col-md-3">
            <label class="etiqueta-campo form-label">Alumno</label>
            <CampoAutocompletado
              v-model="textoAlumnoBuscado"
              :opciones="alumnosFiltrados"
              :obtener-texto="obtenerTextoAlumno"
              placeholder="Escribe para buscar un alumno…"
              ancho-maximo="100%"
              :disabled="!idSeccionElegida || cargandoAlumnos"
              @seleccionar="seleccionarAlumno"
            />
          </div>
          <div class="col-8 col-md-2">
            <label class="etiqueta-campo form-label">Bimestre</label>
            <select v-model.number="bimestre" class="form-select">
              <option :value="null" disabled>Selecciona…</option>
              <option v-for="b in bimestresDisponibles" :key="b" :value="b">Bimestre {{ b }}</option>
            </select>
          </div>
          <div class="col-4 col-md-2 text-md-end">
            <button
              type="button"
              class="btn btn-outline-secondary"
              :disabled="!idInscripcionElegido"
              @click="abrirBoleta"
            >
              <i class="bi bi-journal-text me-1"></i>Boleta
            </button>
          </div>
        </div>

        <AvisoError v-if="errorGrados" :mensaje="errorGrados" variante="pagina" />

        <div v-if="!idSeccionElegida" class="text-center text-secondary py-3">
          Selecciona grado y sección para ver el listado de alumnos.
        </div>
        <div v-else-if="cargandoAlumnos" class="text-center text-secondary py-3">Cargando alumnos…</div>
        <div v-else-if="alumnosDelGrado.length === 0" class="alert alert-secondary">
          Esta sección no tiene alumnos inscritos.
        </div>
        <div v-else class="list-group listado-alumnos mb-3">
          <button
            v-for="alumno in alumnosFiltrados"
            :key="alumno.id_inscripcion"
            type="button"
            class="list-group-item list-group-item-action d-flex justify-content-between align-items-center"
            :class="{ active: alumno.id_inscripcion === idInscripcionElegido }"
            @click="seleccionarAlumno(alumno)"
          >
            {{ alumno.alumno }}
            <span class="badge rounded-pill bg-secondary-subtle text-secondary-emphasis">{{ alumno.seccion }}</span>
          </button>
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
                    No tienes materias asignadas para este alumno en este grado y sección.
                  </td>
                </tr>
              </tbody>
              <tbody v-else>
                <tr v-for="fila in planilla" :key="fila.id_materia">
                  <td class="fw-semibold text-dark text-capitalize">{{ fila.materia }}</td>
                  <td class="text-center">
                    <input
                      :id="`nota-materia-${fila.id_materia}`"
                      :name="`nota-materia-${fila.id_materia}`"
                      :value="fila.nota"
                      @input="actualizarNota(fila, $event)"
                      @focus="alEnfocarNota(fila.id_materia)"
                      @blur="alQuitarFocoNota(fila.id_materia)"
                      type="text"
                      inputmode="numeric"
                      class="form-control form-control-sm text-center"
                      :disabled="!permisosService.puede('calificaciones', 'registrar') || guardando"
                      :readonly="!materiasConFoco.has(fila.id_materia)"
                      autocomplete="off"
                      autocorrect="off"
                      autocapitalize="off"
                      spellcheck="false"
                      data-form-type="other"
                      data-lpignore="true"
                      data-1p-ignore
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
              :disabled="guardando || !hayNotasPorGuardar || !!advertenciaBimestreAnterior"
              @click="pedirGuardadoDeNotas"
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

    <ModalMotivosPorCambio
      id="modalMotivosCambioNotas"
      ref="refModalMotivosCambio"
      titulo="Confirmar Modificación de Calificaciones"
      :contexto="contextoCambios"
      :cambios="cambiosPorJustificar"
      :guardando="guardando"
      :error="errorGuardado"
      @confirmar="guardarNotas"
    />

    <ModalReporteCalificaciones
      ref="refModalReporteCalificaciones"
      :catalogo-alumnos="catalogoAlumnosReporte"
      :grados-del-usuario="gradosDelUsuario"
      :secciones-catalogo="seccionesCatalogo"
      :guardando="generandoReporte"
      :error="errorReporte"
      @generar="generarReporteCalificaciones"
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

.listado-alumnos {
  max-height: 280px;
  overflow-y: auto;
}

.listado-alumnos .list-group-item.active {
  background-color: var(--bs-primary);
  border-color: var(--bs-primary);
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
