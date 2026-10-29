<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import ModalBase from '@/components/modales/ModalBase.vue';
import EvitarAutoCompletado from '@/components/camposInformacion/EvitarAutoCompletado.vue';
import permisosService from '@/services/permisos.service';
import AsignarMateriaIndividual from './AsignarMateriaIndividual.vue';
import AsignarGradoCompleto from './AsignarGradoCompleto.vue';
import AsignarMateriaTodosLosGrados from './AsignarMateriaTodosLosGrados.vue';
import { capitalizarTexto } from '@/utils/capitalizarTexto';
import { etiquetaGrado } from '@/utils/ordenGrados';
import type {
  AsignacionDocente,
  Catedratico,
  DatosAsignarGrado,
  DatosAsignarIndividual,
  DatosAsignarMateria,
  GradoDisponible,
  MateriaDeGrado,
  MateriaDisponible,
  OmitidaAsignacionMasiva,
  ResultadoAsignacionMasiva,
  SeccionDisponible,
} from './tipos';
import { cerrarModal } from '@/utils/modal';

const props = withDefaults(
  defineProps<{
    catedratico: Catedratico | null;
    asignaciones: AsignacionDocente[];
    cargando?: boolean;
    guardando?: boolean;
    idCambiandoEstado?: number | null;
    error?: string | null;
    materias: MateriaDisponible[];
    grados: GradoDisponible[];
    secciones: SeccionDisponible[];
    materiasDelGradoIndividual: MateriaDeGrado[];
    resultadoMasivo?: ResultadoAsignacionMasiva | null;
  }>(),
  {
    cargando: false,
    guardando: false,
    idCambiandoEstado: null,
    error: null,
    resultadoMasivo: null,
  },
);

const emit = defineEmits<{
  'cambiar-grado-individual': [idGrado: number];
  'crear-individual': [datos: DatosAsignarIndividual];
  'asignar-grado': [datos: DatosAsignarGrado];
  'asignar-materia': [datos: DatosAsignarMateria];
  'cambiar-estado': [datos: { id_asignacion: number; activo: boolean; motivo: string }];
}>();

const modo = ref<'individual' | 'grado' | 'materia'>('individual');
const asignacionesActivas = computed(() => props.asignaciones.filter((a) => a.estado === 'activo'));

// Desactivar una cátedra exige un motivo que queda en la bitácora. Como este ya es un modal, el
// motivo se pide en un panel dentro del mismo (no se abre otro modal encima).
const asignacionPorDesactivar = ref<AsignacionDocente | null>(null);
const motivoDesactivacion = ref('');

function pedirMotivoDesactivacion(asignacion: AsignacionDocente) {
  motivoDesactivacion.value = '';
  asignacionPorDesactivar.value = asignacion;
}

function cancelarDesactivacion() {
  asignacionPorDesactivar.value = null;
  motivoDesactivacion.value = '';
}

// Cada vez que se abre el modal con otro catedrático, vuelve al modo por defecto
// (los formularios internos se reinician solos: el :key de abajo los remonta).
watch(
  () => props.catedratico,
  () => {
    modo.value = 'individual';
    cancelarDesactivacion();
  },
);

// Al terminar la petición sin error, la cátedra ya quedó desactivada y el panel se cierra; con
// error se conserva para que el usuario pueda corregir y reintentar.
watch(
  () => props.idCambiandoEstado,
  (nuevo, anterior) => {
    if (nuevo === null && anterior !== null && !props.error) {
      cancelarDesactivacion();
    }
  },
);

// Texto de cada línea en la lista de "clases omitidas" (resultadoMasivo.omitidas): materia
// y grado llegan en minúsculas desde el backend, así que se capitalizan para mostrarlos.
// La sección no necesita capitalizarse (son letras sueltas como "A" o "B").
function textoMateriaOmitida(omitido: OmitidaAsignacionMasiva) {
  return [
    omitido.materia ? capitalizarTexto(omitido.materia) : null,
    omitido.grado ? capitalizarTexto(omitido.grado) : null,
    omitido.seccion,
  ]
    .filter(Boolean)
    .join(' — ');
}

function confirmarDesactivacion() {
  if (!asignacionPorDesactivar.value || !motivoDesactivacion.value.trim()) {
    return;
  }
  emit('cambiar-estado', {
    id_asignacion: asignacionPorDesactivar.value.id_asignacion,
    activo: false,
    motivo: motivoDesactivacion.value.trim(),
  });
}

function cerrar() {
  cerrarModal('modalMateriasDelCatedratico');
}

defineExpose({ cerrar });
</script>

<template>
  <ModalBase
    id="modalMateriasDelCatedratico"
    icono="bi-easel"
    titulo="Materias del Catedrático"
    tamano="grande"
    :error="error"
    ocultar-accion-guardar
  >
    <EvitarAutoCompletado />

    <div class="mb-3">
      <label class="etiqueta-campo form-label">Catedrático</label>
      <p class="form-control-plaintext fw-semibold text-dark mb-0">
        {{ catedratico?.nombre }} {{ catedratico?.apellido }}
      </p>
    </div>

    <div v-if="cargando" class="text-center text-secondary py-4">Cargando cátedras…</div>
    <template v-else>
      <div class="table-responsive mb-4">
        <table class="table table-sm table-hover align-middle mb-0">
          <thead>
            <tr>
              <th>Materia</th>
              <th>Grado</th>
              <th>Sección</th>
              <th>Estado</th>
              <th class="text-center">Acciones</th>
            </tr>
          </thead>
          <tbody v-if="asignacionesActivas.length === 0">
            <tr>
              <td colspan="5" class="text-center text-secondary py-3">
                Este catedrático no tiene cátedras asignadas.
              </td>
            </tr>
          </tbody>
          <tbody v-else>
            <tr v-for="asignacion in asignacionesActivas" :key="asignacion.id_asignacion">
              <td class="fw-semibold text-dark">{{ capitalizarTexto(asignacion.materia) }}</td>
              <td>{{ etiquetaGrado(asignacion) }}</td>
              <td>{{ asignacion.seccion }}</td>
              <td>
                <span class="badge rounded-pill bg-success-subtle text-success">ACTIVA</span>
              </td>
              <td class="text-center">
                <button
                  v-if="permisosService.puede('asignaciones-docente', 'desactivar')"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  title="Desactivar"
                  :disabled="idCambiandoEstado === asignacion.id_asignacion"
                  @click="pedirMotivoDesactivacion(asignacion)"
                >
                  <i class="bi bi-slash-circle"></i>
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div v-if="asignacionPorDesactivar" class="agregar-catedra p-3 rounded-3 mb-4">
        <h3 class="titulo-seccion mb-2">
          Desactivar {{ capitalizarTexto(asignacionPorDesactivar.materia) }} —
          {{ etiquetaGrado(asignacionPorDesactivar) }} {{ asignacionPorDesactivar.seccion }}
        </h3>
        <label class="etiqueta-campo form-label">Motivo de la desactivación <span class="text-danger">*</span></label>
        <textarea
          v-model="motivoDesactivacion"
          class="form-control"
          rows="2"
          maxlength="500"
          placeholder="Ej. el catedrático dejó de impartir esta materia"
          autocomplete="off"
        ></textarea>
        <div class="form-text mb-2">Queda registro de este motivo y de quién desactivó la cátedra.</div>
        <div class="d-flex justify-content-end gap-2">
          <button type="button" class="btn btn-sm btn-outline-secondary" @click="cancelarDesactivacion">
            Cancelar
          </button>
          <button
            type="button"
            class="btn btn-sm btn-primary"
            :disabled="!motivoDesactivacion.trim() || idCambiandoEstado === asignacionPorDesactivar.id_asignacion"
            @click="confirmarDesactivacion"
          >
            {{ idCambiandoEstado === asignacionPorDesactivar.id_asignacion ? 'Desactivando…' : 'Desactivar' }}
          </button>
        </div>
      </div>

      <div v-if="resultadoMasivo" class="mb-4">
        <p v-if="resultadoMasivo.creadas > 0" class="text-success small mb-1">
          Se {{ resultadoMasivo.creadas === 1 ? 'creó' : 'crearon' }} {{ resultadoMasivo.creadas }}
          {{ resultadoMasivo.creadas === 1 ? 'cátedra nueva' : 'cátedras nuevas' }}.
        </p>
        <div v-if="resultadoMasivo.omitidas.length > 0" class="text-warning-emphasis small">
          No se modificaron {{ resultadoMasivo.omitidas.length }}
          {{ resultadoMasivo.omitidas.length === 1 ? 'clase' : 'clases' }} porque ya tenían catedrático:
          <ul class="mb-0">
            <li v-for="(omitido, indice) in resultadoMasivo.omitidas" :key="indice">
              {{ textoMateriaOmitida(omitido) }}: {{ omitido.motivo }}
            </li>
          </ul>
        </div>
      </div>

      <div v-if="permisosService.puede('asignaciones-docente', 'crear')" class="agregar-catedra p-3 rounded-3">
        <h3 class="titulo-seccion mb-2">Agregar materia</h3>

        <div class="btn-group mb-3" role="group">
          <button
            type="button"
            class="btn btn-sm"
            :class="modo === 'individual' ? 'btn-primary' : 'btn-outline-secondary'"
            @click="modo = 'individual'"
          >
            Materia individual
          </button>
          <button
            type="button"
            class="btn btn-sm"
            :class="modo === 'grado' ? 'btn-primary' : 'btn-outline-secondary'"
            @click="modo = 'grado'"
          >
            Grado completo
          </button>
          <button
            type="button"
            class="btn btn-sm"
            :class="modo === 'materia' ? 'btn-primary' : 'btn-outline-secondary'"
            @click="modo = 'materia'"
          >
            Materia en todos los grados
          </button>
        </div>

        <AsignarMateriaIndividual
          v-if="modo === 'individual'"
          :key="`individual-${catedratico?.id_empleado}`"
          :grados="grados"
          :secciones="secciones"
          :materias-del-grado="materiasDelGradoIndividual"
          :asignaciones-activas="asignacionesActivas"
          :guardando="guardando"
          @cambiar-grado="(idGrado) => emit('cambiar-grado-individual', idGrado)"
          @guardar="(datos) => emit('crear-individual', datos)"
        />

        <AsignarGradoCompleto
          v-else-if="modo === 'grado'"
          :key="`grado-${catedratico?.id_empleado}`"
          :catedratico="catedratico"
          :grados="grados"
          :secciones="secciones"
          :guardando="guardando"
          @guardar="(datos) => emit('asignar-grado', datos)"
        />
        <AsignarMateriaTodosLosGrados
          v-else
          :key="`materia-${catedratico?.id_empleado}`"
          :catedratico="catedratico"
          :materias="materias"
          :guardando="guardando"
          @guardar="(datos) => emit('asignar-materia', datos)"
        />
      </div>
    </template>
  </ModalBase>
</template>

<style scoped>
/* Header/footer y sus estilos ahora los resuelve ModalBase.vue. */
.etiqueta-campo {
  font-size: 0.76rem;
  font-weight: 600;
  color: var(--bs-dark);
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.titulo-seccion {
  font-size: 0.8rem;
  font-weight: 700;
  color: var(--bs-dark);
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.agregar-catedra {
  background: var(--bs-primary-bg-subtle);
  border: 1px solid var(--bs-primary-border-subtle);
}

.btn-outline-secondary {
  --bs-btn-color: var(--bs-dark);
  --bs-btn-hover-bg: var(--bs-dark);
  --bs-btn-hover-border-color: var(--bs-dark);
}

.btn-primary {
  --bs-btn-bg: var(--bs-primary);
  --bs-btn-border-color: var(--bs-primary);
  --bs-btn-hover-bg: var(--bs-dark);
  --bs-btn-hover-border-color: var(--bs-dark);
}
</style>
