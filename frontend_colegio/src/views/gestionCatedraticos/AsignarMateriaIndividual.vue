<script setup lang="ts">
import { computed, reactive, watch } from 'vue';
import CampoAutocompletado from '@/components/camposInformacion/CampoAutocompletado.vue';
import type {
  AsignacionDocente,
  DatosAsignarIndividual,
  GradoDisponible,
  MateriaDeGrado,
  SeccionDisponible,
} from './tipos';
import { crearBuscadorListado } from '@/utils/buscadorListado';
import { capitalizarTexto } from '@/utils/capitalizarTexto';
import { etiquetaGrado, ordenarGrados } from '@/utils/ordenGrados';

const props = withDefaults(
  defineProps<{
    grados: GradoDisponible[];
    secciones: SeccionDisponible[];
    materiasDelGrado: MateriaDeGrado[];
    asignacionesActivas: AsignacionDocente[];
    guardando?: boolean;
  }>(),
  { guardando: false },
);

const emit = defineEmits<{
  'cambiar-grado': [idGrado: number];
  guardar: [datos: DatosAsignarIndividual];
}>();

const form = reactive({
  idGrado: null as number | null,
  idSeccion: null as number | null,
});

// Mismo orden que el resto del sistema: de mayor a menor nivel académico y, dentro de
// Básico/Primaria, de grado más alto a más bajo (ver utils/ordenGrados.ts).
const gradosOrdenados = computed(() => ordenarGrados(props.grados));

const seccionesDelGrado = computed(() => props.secciones.filter((s) => s.id_grado === form.idGrado));

// Una materia deja de ofrecerse en cuanto este catedrático ya la tiene activa en el
// grado y sección elegidos: volver a elegirla solo reactivaría la misma clase.
const materiasDisponibles = computed(() =>
  props.materiasDelGrado.filter(
    (materia) =>
      materia.estado === 'activo' &&
      !props.asignacionesActivas.some(
        (a) =>
          a.estado === 'activo' &&
          a.id_grado === form.idGrado &&
          a.id_seccion === form.idSeccion &&
          a.id_materia === materia.id_materia,
      ),
  ),
);

const {
  textoBuscado: textoMateriaBuscado,
  idElegido: idMateriaElegido,
  opcionesFiltradas: materiasFiltradas,
  obtenerTexto: obtenerTextoMateria,
  limpiar: limpiarBusquedaMateria,
} = crearBuscadorListado(materiasDisponibles, (m) => m.id_materia, (m) => capitalizarTexto(m.nombre));

function seleccionarMateria(materia: MateriaDeGrado) {
  textoMateriaBuscado.value = obtenerTextoMateria(materia);
}

function onCambiarGrado() {
  form.idSeccion = null;
  limpiarBusquedaMateria();
  if (form.idGrado) {
    emit('cambiar-grado', form.idGrado);
  }
}

// La disponibilidad de materias depende también de la sección (no solo del grado),
// así que cambiar de sección puede dejar elegida una materia que ya no aplica.
watch(() => form.idSeccion, limpiarBusquedaMateria);

function guardar() {
  if (!idMateriaElegido.value || !form.idGrado || !form.idSeccion) {
    return;
  }
  emit('guardar', { id_materia: idMateriaElegido.value, id_grado: form.idGrado, id_seccion: form.idSeccion });
  limpiarBusquedaMateria();
}
</script>

<template>
  <div class="row g-2 align-items-end">
    <div class="col-md-4">
      <label class="etiqueta-campo form-label">Grado</label>
      <select v-model="form.idGrado" class="form-select" @change="onCambiarGrado">
        <option :value="null" disabled>Selecciona un grado…</option>
        <option v-for="grado in gradosOrdenados" :key="grado.id_grado" :value="grado.id_grado">
          {{ etiquetaGrado(grado) }}
        </option>
      </select>
    </div>
    <div class="col-md-4">
      <label class="etiqueta-campo form-label">Sección</label>
      <select v-model="form.idSeccion" class="form-select" :disabled="!form.idGrado">
        <option :value="null" disabled>Selecciona una sección…</option>
        <option v-for="seccion in seccionesDelGrado" :key="seccion.id_seccion" :value="seccion.id_seccion">
          {{ seccion.nombre }}
        </option>
      </select>
    </div>
    <div class="col-md-4">
      <label class="etiqueta-campo form-label">Materia</label>
      <CampoAutocompletado
        v-model="textoMateriaBuscado"
        :opciones="materiasFiltradas"
        :obtener-texto="obtenerTextoMateria"
        :placeholder="form.idGrado ? 'Escribe para buscar una materia…' : 'Primero selecciona un grado…'"
        ancho-maximo="100%"
        :disabled="!form.idGrado"
        @seleccionar="seleccionarMateria"
      />
      <div v-if="form.idGrado && materiasDelGrado.length === 0" class="form-text">
        Este grado no tiene materias vinculadas.
      </div>
      <div v-else-if="form.idGrado && form.idSeccion && materiasDisponibles.length === 0" class="form-text">
        Ya tienes asignadas todas las materias de este grado en esta sección.
      </div>
    </div>
  </div>
  <div class="text-end mt-2">
    <button
      type="button"
      class="btn btn-primary"
      :disabled="!idMateriaElegido || !form.idSeccion || guardando"
      @click="guardar"
    >
      {{ guardando ? 'Asignando…' : 'Asignar' }}
    </button>
  </div>
</template>

<style scoped>
.etiqueta-campo {
  font-size: 0.76rem;
  font-weight: 600;
  color: var(--bs-dark);
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.btn-primary {
  --bs-btn-bg: var(--bs-primary);
  --bs-btn-border-color: var(--bs-primary);
  --bs-btn-hover-bg: var(--bs-dark);
  --bs-btn-hover-border-color: var(--bs-dark);
}

.form-select:focus {
  border-color: var(--bs-primary);
  box-shadow: 0 0 0 0.25rem rgba(var(--bs-primary-rgb), 0.15);
}
</style>
