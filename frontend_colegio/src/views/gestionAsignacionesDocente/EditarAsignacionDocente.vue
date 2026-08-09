<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive, watch } from 'vue';
import ModalBase from '@/components/modales/ModalBase.vue';
import type {
  AsignacionDocente,
  CatedraticoDisponible,
  DatosEdicionAsignacion,
  GradoDisponible,
  MateriaDisponible,
  SeccionDisponible,
} from './tipos';
import { cerrarModal } from '@/utils/modal';
import { crearBuscadorListado } from '@/utils/buscadorListado';

const props = withDefaults(
  defineProps<{
    asignacion: AsignacionDocente | null;
    catedraticos?: CatedraticoDisponible[];
    materias?: MateriaDisponible[];
    grados?: GradoDisponible[];
    secciones?: SeccionDisponible[];
    guardando?: boolean;
    error?: string | null;
  }>(),
  {
    catedraticos: () => [],
    materias: () => [],
    grados: () => [],
    secciones: () => [],
    guardando: false,
    error: null,
  },
);

const emit = defineEmits<{
  guardar: [datos: DatosEdicionAsignacion];
}>();

const form = reactive({
  idMateria: null as number | null,
  idGrado: null as number | null,
  idSeccion: null as number | null,
});

const {
  textoBuscado: textoCatedraticoBuscado,
  idElegido: idCatedraticoElegido,
  opcionesFiltradas: catedraticosFiltrados,
  obtenerTexto: obtenerTextoCatedratico,
} = crearBuscadorListado(
  computed(() => props.catedraticos),
  (c) => c.id_empleado,
  (c) => `${c.nombre} ${c.apellido} — #${c.id_empleado}`,
);

const seccionesDelGrado = computed(() => props.secciones.filter((s) => s.id_grado === form.idGrado));

function onCambiarGrado() {
  form.idSeccion = null;
}

// Precarga el texto del buscador y el id directamente (no depende de que el
// catedrático siga apareciendo en el catálogo de activos): así, si el catedrático
// de una asignación antigua fue desactivado después, la edición del resto de
// campos (materia/grado/sección) no queda bloqueada por no encontrarlo.
function cargarFormulario(asignacion: AsignacionDocente | null) {
  form.idMateria = asignacion?.id_materia ?? null;
  form.idGrado = asignacion?.id_grado ?? null;
  form.idSeccion = asignacion?.id_seccion ?? null;
  textoCatedraticoBuscado.value = asignacion ? `${asignacion.catedratico} — #${asignacion.id_empleado}` : '';
  idCatedraticoElegido.value = asignacion?.id_empleado ?? null;
}

// Precarga el formulario cada vez que se selecciona una asignación distinta para editar.
watch(() => props.asignacion, cargarFormulario, { immediate: true });

// Si se reabre el modal para la misma asignación (misma referencia, el watch de
// arriba no se dispara), se vuelve a cargar desde props.asignacion para descartar
// cualquier cambio sin guardar de una apertura anterior.
function recargarAlAbrir() {
  cargarFormulario(props.asignacion);
}
let elementoModal: HTMLElement | null = null;
onMounted(() => {
  elementoModal = document.getElementById('modalEditarAsignacionDocente');
  elementoModal?.addEventListener('show.bs.modal', recargarAlAbrir);
});
onUnmounted(() => {
  elementoModal?.removeEventListener('show.bs.modal', recargarAlAbrir);
});

function guardar() {
  if (!props.asignacion || !idCatedraticoElegido.value || !form.idMateria || !form.idGrado || !form.idSeccion) {
    return;
  }
  emit('guardar', {
    id_asignacion: props.asignacion.id_asignacion,
    id_empleado: idCatedraticoElegido.value,
    id_materia: form.idMateria,
    id_grado: form.idGrado,
    id_seccion: form.idSeccion,
  });
}

function cerrar() {
  cerrarModal('modalEditarAsignacionDocente');
}

defineExpose({ cerrar });
</script>

<template>
  <ModalBase
    id="modalEditarAsignacionDocente"
    icono="bi-pencil-square"
    titulo="Editar Asignación de Cátedra"
    texto-guardar="Guardar Cambios"
    :error="error"
    :guardando="guardando"
    :deshabilitar-guardar="!idCatedraticoElegido || !form.idMateria || !form.idGrado || !form.idSeccion"
    @guardar="guardar"
  >
    <div class="mb-3">
      <label class="etiqueta-campo form-label">Catedrático <span class="text-danger">*</span></label>
      <input
        v-model="textoCatedraticoBuscado"
        list="listaCatedraticosEdicionAsignacion"
        type="text"
        class="form-control"
        placeholder="Escribe para buscar un catedrático…"
        autocomplete="off"
      />
      <datalist id="listaCatedraticosEdicionAsignacion">
        <option v-for="catedratico in catedraticosFiltrados" :key="catedratico.id_empleado" :value="obtenerTextoCatedratico(catedratico)" />
      </datalist>
    </div>

    <div class="mb-3">
      <label class="etiqueta-campo form-label">Materia <span class="text-danger">*</span></label>
      <select v-model="form.idMateria" class="form-select">
        <option :value="null" disabled>Selecciona una materia…</option>
        <option v-for="materia in materias" :key="materia.id_materia" :value="materia.id_materia">
          {{ materia.nombre }}
        </option>
      </select>
    </div>

    <div class="row g-3">
      <div class="col-md-6">
        <label class="etiqueta-campo form-label">Grado <span class="text-danger">*</span></label>
        <select v-model="form.idGrado" class="form-select" @change="onCambiarGrado">
          <option :value="null" disabled>Selecciona un grado…</option>
          <option v-for="grado in grados" :key="grado.id_grado" :value="grado.id_grado">
            {{ grado.nombre }}
          </option>
        </select>
      </div>
      <div class="col-md-6">
        <label class="etiqueta-campo form-label">Sección <span class="text-danger">*</span></label>
        <select v-model="form.idSeccion" class="form-select" :disabled="!form.idGrado">
          <option :value="null" disabled>
            {{ form.idGrado ? 'Selecciona una sección…' : 'Primero selecciona un grado…' }}
          </option>
          <option v-for="seccion in seccionesDelGrado" :key="seccion.id_seccion" :value="seccion.id_seccion">
            {{ seccion.nombre }}
          </option>
        </select>
        <div v-if="form.idGrado && seccionesDelGrado.length === 0" class="form-text">
          Este grado no tiene secciones activas.
        </div>
      </div>
    </div>
  </ModalBase>
</template>

<style scoped>
/* Header/footer y sus estilos ahora los resuelve ModalBase.vue. Aquí solo queda
   lo específico del contenido de este formulario. */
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
