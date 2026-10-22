<script setup lang="ts">
import { computed } from 'vue';
import ModalBase from '@/components/modales/ModalBase.vue';
import type { AlumnoDeEncargado, AlumnoDisponible, DatosDesvincularAlumno, DatosVincularAlumno, Encargado } from './tipos';
import { cerrarModal } from '@/utils/modal';
import { crearBuscadorListado } from '@/utils/buscadorListado';

const props = withDefaults(
  defineProps<{
    encargado: Encargado | null;
    catalogo: AlumnoDisponible[];
    vinculados: AlumnoDeEncargado[];
    cargando?: boolean;
    guardando?: boolean;
    idDesactivando?: string | null;
    error?: string | null;
  }>(),
  {
    cargando: false,
    guardando: false,
    idDesactivando: null,
    error: null,
  },
);

const emit = defineEmits<{
  vincular: [datos: DatosVincularAlumno];
  desvincular: [datos: DatosDesvincularAlumno];
}>();

// El código personal ya es visible y significativo para el usuario en Gestión de Alumnos, así
// que se usa como desambiguador cuando dos alumnos comparten nombre y apellido.
function textoOpcion(alumno: AlumnoDisponible | AlumnoDeEncargado) {
  return `${alumno.id_alumno} — ${alumno.nombre} ${alumno.apellido}`;
}

// El catálogo ya viene filtrado a alumnos activos (GET /alumnos/selector). Solo se puede
// elegir uno que el encargado no tenga ya vinculado. Si tuvo un vínculo y quedó inactivo,
// sigue apareciendo aquí: volver a elegirlo es lo que lo reactiva.
const catalogoDisponible = computed(() =>
  props.catalogo.filter(
    (alumno) => !props.vinculados.some((v) => v.id_alumno === alumno.id_alumno && v.estado === 'activo'),
  ),
);

const vinculadosActivos = computed(() => props.vinculados.filter((v) => v.estado === 'activo'));

const {
  textoBuscado: textoAlumnoBuscado,
  idElegido: idAlumnoElegido,
  opcionesFiltradas,
  limpiar: limpiarBusquedaAlumno,
} = crearBuscadorListado(catalogoDisponible, (a) => a.id_alumno, textoOpcion);

function vincular() {
  if (!props.encargado || !idAlumnoElegido.value) {
    return;
  }
  emit('vincular', {
    id_alumno: idAlumnoElegido.value,
    id_encargado: props.encargado.id_encargado,
  });
  limpiarBusquedaAlumno();
}

function desvincular(idAlumno: string) {
  if (!props.encargado) {
    return;
  }
  emit('desvincular', { id_alumno: idAlumno, id_encargado: props.encargado.id_encargado });
}

function cerrar() {
  cerrarModal('modalAlumnosDeEncargado');
}

defineExpose({ cerrar });
</script>

<template>
  <ModalBase
    id="modalAlumnosDeEncargado"
    icono="bi-mortarboard"
    titulo="Alumnos del Encargado"
    tamano="grande"
    :error="error"
    ocultar-accion-guardar
  >
    <div class="mb-3">
      <label class="etiqueta-campo form-label">Encargado</label>
      <p class="form-control-plaintext fw-semibold text-dark mb-0">{{ encargado?.nombre }} {{ encargado?.apellido }}</p>
    </div>

    <label class="etiqueta-campo form-label">Alumnos</label>

    <div v-if="cargando" class="text-center text-secondary py-4">Cargando alumnos vinculados…</div>
    <template v-else>
      <div class="table-responsive mb-4">
        <table class="table table-sm table-hover align-middle mb-0">
          <thead>
            <tr>
              <th>Código Personal</th>
              <th>Nombre</th>
              <th>Apellido</th>
              <th class="text-center">Acciones</th>
            </tr>
          </thead>
          <tbody v-if="vinculadosActivos.length === 0">
            <tr>
              <td colspan="4" class="text-center text-secondary py-3">
                Este encargado no tiene alumnos vinculados.
              </td>
            </tr>
          </tbody>
          <tbody v-else>
            <tr v-for="alumno in vinculadosActivos" :key="alumno.id_alumno">
              <td class="fw-semibold text-dark">{{ alumno.id_alumno }}</td>
              <td>{{ alumno.nombre }}</td>
              <td>{{ alumno.apellido }}</td>
              <td class="text-center">
                <button
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  title="Desvincular"
                  :disabled="idDesactivando === alumno.id_alumno"
                  @click="desvincular(alumno.id_alumno)"
                >
                  <i class="bi bi-slash-circle"></i>
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="agregar-excepcion p-3 rounded-3">
        <h3 class="titulo-seccion mb-2">Vincular alumno</h3>
        <div class="row g-2 align-items-end">
          <div class="col-8 col-md-9">
            <label class="etiqueta-campo form-label">Alumno</label>
            <input
              v-model="textoAlumnoBuscado"
              list="listaAlumnosDisponibles"
              type="text"
              class="form-control"
              placeholder="Escribe para buscar un alumno…"
              autocomplete="off"
            />
            <datalist id="listaAlumnosDisponibles">
              <option v-for="alumno in opcionesFiltradas" :key="alumno.id_alumno" :value="textoOpcion(alumno)" />
            </datalist>
            <div v-if="textoAlumnoBuscado && !idAlumnoElegido" class="form-text">
              ¿No encuentras al alumno? Créalo primero en Gestión de Estudiantes.
            </div>
          </div>
          <div class="col-4 col-md-3 text-md-end">
            <button
              type="button"
              class="btn btn-primary w-100"
              :disabled="!idAlumnoElegido || guardando"
              @click="vincular"
            >
              {{ guardando ? 'Vinculando…' : 'Vincular' }}
            </button>
          </div>
        </div>
      </div>
    </template>
  </ModalBase>
</template>

<style scoped>
/* Header/footer y sus estilos ahora los resuelve ModalBase.vue. .btn-primary y
   .btn-outline-secondary sí siguen aquí: a diferencia de los demás modales, este
   los usa dentro del cuerpo (botones "Vincular" y "Desvincular"), no en el footer. */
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

.agregar-excepcion {
  background: var(--bs-primary-bg-subtle);
  border: 1px solid var(--bs-primary-border-subtle);
}

.btn-primary {
  --bs-btn-bg: var(--bs-primary);
  --bs-btn-border-color: var(--bs-primary);
  --bs-btn-hover-bg: var(--bs-dark);
  --bs-btn-hover-border-color: var(--bs-dark);
}

.btn-outline-secondary {
  --bs-btn-color: var(--bs-dark);
  --bs-btn-hover-bg: var(--bs-dark);
  --bs-btn-hover-border-color: var(--bs-dark);
}

.form-control:focus {
  border-color: var(--bs-primary);
  box-shadow: 0 0 0 0.25rem rgba(var(--bs-primary-rgb), 0.15);
}
</style>
