<script setup lang="ts">
import { onMounted, ref } from 'vue';
import api from '@/services/api';
import permisosService from '@/services/permisos.service';
import MateriasDelCatedratico from './MateriasDelCatedratico.vue';
import type {
  AsignacionDocente,
  Catedratico,
  DatosAsignarGrado,
  DatosAsignarIndividual,
  DatosAsignarMateria,
  GradoDisponible,
  MateriaDeGrado,
  MateriaDisponible,
  ResultadoAsignacionMasiva,
  SeccionDisponible,
} from './tipos';
import { abrirModal } from '@/utils/modal';

const emit = defineEmits<{
  exito: [mensaje: string];
}>();

// Catálogos de apoyo para el modal: si alguno falla, ese <select> simplemente
// queda vacío y no bloquea el resto del modal.
const materiasDisponibles = ref<MateriaDisponible[]>([]);
const gradosDisponibles = ref<GradoDisponible[]>([]);
const seccionesDisponibles = ref<SeccionDisponible[]>([]);

async function cargarMateriasDisponibles() {
  try {
    const response = await api.get('/materias/selector');
    materiasDisponibles.value = response.data as MateriaDisponible[];
  } catch (err) {
    // ver comentario de arriba
  }
}

async function cargarGradosDisponibles() {
  try {
    const response = await api.get('/grados/selector');
    gradosDisponibles.value = (response.data as any[]).map((g) => ({
      id_grado: g.id_grado,
      grado: g.nombre,
      nivel: g.nivel,
    }));
  } catch (err) {
    // ver comentario de arriba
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

async function cargarSeccionesDisponibles() {
  try {
    const idCiclo = await obtenerIdCicloActivo();
    if (!idCiclo) {
      seccionesDisponibles.value = [];
      return;
    }
    const response = await api.get('/asignacion-secciones', { params: { id_ciclo: idCiclo } });
    seccionesDisponibles.value = (response.data as any[])
      .filter((gs) => gs.estado === 'activo')
      .map((gs) => ({ id_grado_seccion: gs.id_grado_seccion, id_grado: gs.id_grado, nombre: gs.seccion, estado: gs.estado }));
  } catch (err) {
    // ver comentario de arriba
  }
}

onMounted(() => {
  if (permisosService.puede('asignaciones-docente', 'crear')) {
    cargarMateriasDisponibles();
    cargarGradosDisponibles();
    cargarSeccionesDisponibles();
  }
});

const catedratico = ref<Catedratico | null>(null);
const asignaciones = ref<AsignacionDocente[]>([]);
const cargando = ref(false);
const error = ref<string | null>(null);
const guardando = ref(false);
const idCambiandoEstado = ref<number | null>(null);
const materiasDelGradoIndividual = ref<MateriaDeGrado[]>([]);
const resultadoMasivo = ref<ResultadoAsignacionMasiva | null>(null);

async function cargarAsignaciones(idEmpleado: number) {
  cargando.value = true;
  error.value = null;

  try {
    const response = await api.get(`/catedraticos/${idEmpleado}/asignaciones`);
    asignaciones.value = response.data;
  } catch (err) {
    error.value = 'No se pudieron cargar las cátedras del catedrático';
  } finally {
    cargando.value = false;
  }
}

function abrir(elCatedratico: Catedratico) {
  error.value = null;
  resultadoMasivo.value = null;
  materiasDelGradoIndividual.value = [];
  catedratico.value = elCatedratico;
  asignaciones.value = [];
  abrirModal('modalMateriasDelCatedratico');
  cargarAsignaciones(elCatedratico.id_empleado);
}

async function onCambiarGradoIndividual(idGrado: number) {
  materiasDelGradoIndividual.value = [];
  try {
    const response = await api.get(`/grados/${idGrado}/materias`);
    materiasDelGradoIndividual.value = (response.data as MateriaDeGrado[]).filter(
      (m) => m.estado === 'activo',
    );
  } catch (err) {
    error.value = 'No se pudieron cargar las materias de este grado';
  }
}

async function onCrearIndividual(datos: DatosAsignarIndividual) {
  if (!catedratico.value) {
    return;
  }
  error.value = null;
  resultadoMasivo.value = null;
  guardando.value = true;

  try {
    await api.post('/asignaciones-docente', { id_empleado: catedratico.value.id_empleado, ...datos });
    await cargarAsignaciones(catedratico.value.id_empleado);
    emit('exito', 'Cátedra asignada correctamente');
  } catch (err: any) {
    error.value = err.response?.data?.message ?? 'No se pudo asignar la cátedra';
  } finally {
    guardando.value = false;
  }
}

async function onAsignarGrado(datos: DatosAsignarGrado) {
  if (!catedratico.value) {
    return;
  }
  error.value = null;
  resultadoMasivo.value = null;
  guardando.value = true;

  try {
    const response = await api.post(`/catedraticos/${catedratico.value.id_empleado}/asignaciones/grado`, datos);
    resultadoMasivo.value = response.data;
    await cargarAsignaciones(catedratico.value.id_empleado);
  } catch (err: any) {
    error.value = err.response?.data?.message ?? 'No se pudo asignar el grado completo';
  } finally {
    guardando.value = false;
  }
}

async function onAsignarMateria(datos: DatosAsignarMateria) {
  if (!catedratico.value) {
    return;
  }
  error.value = null;
  resultadoMasivo.value = null;
  guardando.value = true;

  try {
    const response = await api.post(
      `/catedraticos/${catedratico.value.id_empleado}/asignaciones/materia`,
      datos,
    );
    resultadoMasivo.value = response.data;
    await cargarAsignaciones(catedratico.value.id_empleado);
  } catch (err: any) {
    error.value = err.response?.data?.message ?? 'No se pudo asignar la materia en todos los grados';
  } finally {
    guardando.value = false;
  }
}

async function onCambiarEstado(datos: { id_asignacion: number; activo: boolean; motivo: string }) {
  if (!catedratico.value) {
    return;
  }
  idCambiandoEstado.value = datos.id_asignacion;
  error.value = null;

  try {
    await api.patch(`/asignaciones-docente/${datos.id_asignacion}/estado`, {
      activo: datos.activo,
      motivo: datos.motivo,
    });
    await cargarAsignaciones(catedratico.value.id_empleado);
  } catch (err: any) {
    error.value = err.response?.data?.message ?? 'No se pudo cambiar el estado de la cátedra';
  } finally {
    idCambiandoEstado.value = null;
  }
}

defineExpose({ abrir });
</script>

<template>
  <MateriasDelCatedratico
    :catedratico="catedratico"
    :asignaciones="asignaciones"
    :cargando="cargando"
    :guardando="guardando"
    :id-cambiando-estado="idCambiandoEstado"
    :error="error"
    :materias="materiasDisponibles"
    :grados="gradosDisponibles"
    :secciones="seccionesDisponibles"
    :materias-del-grado-individual="materiasDelGradoIndividual"
    :resultado-masivo="resultadoMasivo"
    @cambiar-grado-individual="onCambiarGradoIndividual"
    @crear-individual="onCrearIndividual"
    @asignar-grado="onAsignarGrado"
    @asignar-materia="onAsignarMateria"
    @cambiar-estado="onCambiarEstado"
  />
</template>
