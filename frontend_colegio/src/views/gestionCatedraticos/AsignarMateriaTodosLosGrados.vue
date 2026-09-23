<script setup lang="ts">
import { computed } from 'vue';
import CampoAutocompletado from '@/components/camposInformacion/CampoAutocompletado.vue';
import type { Catedratico, DatosAsignarMateria, MateriaDisponible } from './tipos';
import { crearBuscadorListado } from '@/utils/buscadorListado';
import { capitalizarTexto } from '@/utils/capitalizarTexto';

const props = withDefaults(
  defineProps<{
    catedratico: Catedratico | null;
    materias: MateriaDisponible[];
    guardando?: boolean;
  }>(),
  { guardando: false },
);

const emit = defineEmits<{
  guardar: [datos: DatosAsignarMateria];
}>();

const materiasRef = computed(() => props.materias);
const {
  textoBuscado: textoMateriaBuscado,
  idElegido: idMateriaElegido,
  opcionesFiltradas: materiasFiltradas,
  obtenerTexto: obtenerTextoMateria,
  limpiar: limpiarBusquedaMateria,
} = crearBuscadorListado(materiasRef, (m) => m.id_materia, (m) => capitalizarTexto(m.nombre));

function seleccionarMateria(materia: MateriaDisponible) {
  textoMateriaBuscado.value = obtenerTextoMateria(materia);
}

function guardar() {
  if (!idMateriaElegido.value) {
    return;
  }
  emit('guardar', { id_materia: idMateriaElegido.value });
  limpiarBusquedaMateria();
}
</script>

<template>
  <p class="form-text">
    Se asignará esta materia a <strong>{{ catedratico?.nombre }} {{ catedratico?.apellido }}</strong> en todos
    los grados y secciones donde esté activa. Las clases que ya tengan otro catedrático activo no se
    modificarán.
  </p>
  <div class="row g-2 align-items-end">
    <div class="col-md-8">
      <label class="etiqueta-campo form-label">Materia</label>
      <CampoAutocompletado
        v-model="textoMateriaBuscado"
        :opciones="materiasFiltradas"
        :obtener-texto="obtenerTextoMateria"
        placeholder="Escribe para buscar una materia…"
        ancho-maximo="100%"
        @seleccionar="seleccionarMateria"
      />
    </div>
    <div class="col-md-4 text-md-end">
      <button type="button" class="btn btn-primary w-100" :disabled="!idMateriaElegido || guardando" @click="guardar">
        {{ guardando ? 'Asignando…' : 'Asignar en todos los grados' }}
      </button>
    </div>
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
