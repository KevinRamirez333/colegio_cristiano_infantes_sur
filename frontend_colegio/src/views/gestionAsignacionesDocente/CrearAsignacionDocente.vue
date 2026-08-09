<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive } from 'vue';
import ModalBase from '@/components/modales/ModalBase.vue';
import type {
  CatedraticoDisponible,
  DatosNuevaAsignacion,
  GradoDisponible,
  MateriaDisponible,
  SeccionDisponible,
} from './tipos';
import { cerrarModal } from '@/utils/modal';
import { crearBuscadorListado } from '@/utils/buscadorListado';

const props = withDefaults(
  defineProps<{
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
  guardar: [datos: DatosNuevaAsignacion];
}>();

const form = reactive({
  idMateria: null as number | null,
  idGrado: null as number | null,
  idSeccion: null as number | null,
});

// Buscador del catedrático: mismo util que CatedraticosDeRecepcion.vue, filtrado
// a catedráticos activos (ya lo filtra GestionAsignacionDocente.vue al cargarlos).
const {
  textoBuscado: textoCatedraticoBuscado,
  idElegido: idCatedraticoElegido,
  opcionesFiltradas: catedraticosFiltrados,
  obtenerTexto: obtenerTextoCatedratico,
  limpiar: limpiarBusquedaCatedratico,
} = crearBuscadorListado(
  computed(() => props.catedraticos),
  (c) => c.id_empleado,
  (c) => `${c.nombre} ${c.apellido} — #${c.id_empleado}`,
);

// La sección se filtra en cascada por el grado elegido: no hace falta pedirle nada
// nuevo al backend, ya se cargaron todas las secciones activas en la pantalla padre.
const seccionesDelGrado = computed(() => props.secciones.filter((s) => s.id_grado === form.idGrado));

function onCambiarGrado() {
  form.idSeccion = null;
}

function limpiarFormulario() {
  form.idMateria = null;
  form.idGrado = null;
  form.idSeccion = null;
  limpiarBusquedaCatedratico();
}

function guardar() {
  if (!idCatedraticoElegido.value || !form.idMateria || !form.idGrado || !form.idSeccion) {
    return;
  }
  emit('guardar', {
    id_empleado: idCatedraticoElegido.value,
    id_materia: form.idMateria,
    id_grado: form.idGrado,
    id_seccion: form.idSeccion,
  });
}

function cerrar() {
  cerrarModal('modalCrearAsignacionDocente');
}

// Limpia los campos cada vez que se abre el modal, para que no arrastre
// los datos de la asignación creada en la apertura anterior.
let elementoModal: HTMLElement | null = null;
onMounted(() => {
  elementoModal = document.getElementById('modalCrearAsignacionDocente');
  elementoModal?.addEventListener('show.bs.modal', limpiarFormulario);
});
onUnmounted(() => {
  elementoModal?.removeEventListener('show.bs.modal', limpiarFormulario);
});

defineExpose({ cerrar });
</script>

<template>
  <ModalBase
    id="modalCrearAsignacionDocente"
    icono="bi-easel"
    titulo="Nueva Asignación de Cátedra"
    texto-guardar="Guardar Asignación"
    :error="error"
    :guardando="guardando"
    :deshabilitar-guardar="!idCatedraticoElegido || !form.idMateria || !form.idGrado || !form.idSeccion"
    @guardar="guardar"
  >
    <div class="mb-3">
      <label class="etiqueta-campo form-label">Catedrático <span class="text-danger">*</span></label>
      <input
        v-model="textoCatedraticoBuscado"
        list="listaCatedraticosAsignacion"
        type="text"
        class="form-control"
        placeholder="Escribe para buscar un catedrático…"
        autocomplete="off"
      />
      <datalist id="listaCatedraticosAsignacion">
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
