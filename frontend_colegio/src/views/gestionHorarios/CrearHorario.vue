<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive } from 'vue';
import ModalBase from '@/components/modales/ModalBase.vue';
import type { AsignacionParaHorario, DatosNuevoHorario } from './tipos';
import { cerrarModal } from '@/utils/modal';
import { crearBuscadorListado } from '@/utils/buscadorListado';
import { capitalizarTexto } from '@/utils/capitalizarTexto';
import CampoAutocompletado from '@/components/camposInformacion/CampoAutocompletado.vue';

const DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'];

const props = withDefaults(
  defineProps<{
    asignaciones?: AsignacionParaHorario[];
    guardando?: boolean;
    error?: string | null;
  }>(),
  {
    asignaciones: () => [],
    guardando: false,
    error: null,
  },
);

const emit = defineEmits<{
  guardar: [datos: DatosNuevoHorario];
}>();

const form = reactive({
  idAsignacion: null as number | null,
  dia: 'Lunes',
  horaInicio: '',
  horaFin: '',
});

// Un catedrático puede tener varias asignaciones activas (distintas materias/
// grados/secciones); el buscador lista cada catedrático una sola vez.
const catedraticosConAsignacion = computed(() => {
  const vistos = new Map<number, AsignacionParaHorario>();
  for (const asignacion of props.asignaciones) {
    if (!vistos.has(asignacion.id_empleado)) {
      vistos.set(asignacion.id_empleado, asignacion);
    }
  }
  return Array.from(vistos.values());
});

const {
  textoBuscado: textoCatedraticoBuscado,
  idElegido: idCatedraticoElegido,
  opcionesFiltradas: catedraticosFiltrados,
  obtenerTexto: obtenerTextoCatedratico,
  limpiar: limpiarBusquedaCatedratico,
} = crearBuscadorListado(
  catedraticosConAsignacion,
  (a) => a.id_empleado,
  (a) => `${a.catedratico} — #${a.id_empleado}`,
);

// La asignación se filtra en cascada por el catedrático elegido en el buscador.
const asignacionesDelCatedratico = computed(() =>
  props.asignaciones.filter((a) => a.id_empleado === idCatedraticoElegido.value),
);

function onCambiarCatedratico() {
  form.idAsignacion = null;
}

function limpiarFormulario() {
  form.idAsignacion = null;
  form.dia = 'Lunes';
  form.horaInicio = '';
  form.horaFin = '';
  limpiarBusquedaCatedratico();
}

const horaInvalida = computed(
  () => !!form.horaInicio && !!form.horaFin && form.horaFin <= form.horaInicio,
);

function guardar() {
  if (!form.idAsignacion || !form.dia || !form.horaInicio || !form.horaFin || horaInvalida.value) {
    return;
  }
  emit('guardar', {
    id_asignacion: form.idAsignacion,
    dia: form.dia,
    hora_inicio: form.horaInicio,
    hora_fin: form.horaFin,
  });
}

function cerrar() {
  cerrarModal('modalCrearHorario');
}

// Limpia los campos cada vez que se abre el modal, para que no arrastre
// los datos del horario creado en la apertura anterior.
let elementoModal: HTMLElement | null = null;
onMounted(() => {
  elementoModal = document.getElementById('modalCrearHorario');
  elementoModal?.addEventListener('show.bs.modal', limpiarFormulario);
});
onUnmounted(() => {
  elementoModal?.removeEventListener('show.bs.modal', limpiarFormulario);
});

defineExpose({ cerrar });
</script>

<template>
  <ModalBase
    id="modalCrearHorario"
    icono="bi-calendar3"
    titulo="Nuevo Horario"
    texto-guardar="Guardar Horario"
    :error="error"
    :guardando="guardando"
    :deshabilitar-guardar="!form.idAsignacion || !form.horaInicio || !form.horaFin || horaInvalida"
    @guardar="guardar"
  >
    <div class="mb-3">
      <label class="etiqueta-campo form-label">Catedrático <span class="text-danger">*</span></label>
      <CampoAutocompletado
        v-model="textoCatedraticoBuscado"
        :opciones="catedraticosFiltrados"
        :obtener-texto="obtenerTextoCatedratico"
        placeholder="Escribe para buscar un catedrático…"
        @update:model-value="onCambiarCatedratico"
        @seleccionar="textoCatedraticoBuscado = obtenerTextoCatedratico($event); onCambiarCatedratico()"
      />
      <div v-if="asignaciones.length === 0" class="form-text">
        No hay asignaciones activas. Primero asigna catedráticos en Asignación de Cátedras.
      </div>
    </div>

    <div class="mb-3">
      <label class="etiqueta-campo form-label">Materia <span class="text-danger">*</span></label>
      <select v-model="form.idAsignacion" class="form-select" :disabled="!idCatedraticoElegido">
        <option :value="null" disabled>
          {{ idCatedraticoElegido ? 'Selecciona una materia…' : 'Primero selecciona un catedrático…' }}
        </option>
        <option v-for="asignacion in asignacionesDelCatedratico" :key="asignacion.id_asignacion" :value="asignacion.id_asignacion">
          {{ capitalizarTexto(asignacion.materia) }} — {{ capitalizarTexto(asignacion.grado) }} {{ asignacion.seccion }} ({{ capitalizarTexto(asignacion.nivel) }})
        </option>
      </select>
    </div>

    <div class="row g-3">
      <div class="col-md-4">
        <label class="etiqueta-campo form-label">Día <span class="text-danger">*</span></label>
        <select v-model="form.dia" class="form-select">
          <option v-for="dia in DIAS" :key="dia" :value="dia">{{ dia }}</option>
        </select>
      </div>
      <div class="col-md-4">
        <label class="etiqueta-campo form-label">Hora Inicio <span class="text-danger">*</span></label>
        <input v-model="form.horaInicio" type="time" class="form-control" />
      </div>
      <div class="col-md-4">
        <label class="etiqueta-campo form-label">Hora Fin <span class="text-danger">*</span></label>
        <input v-model="form.horaFin" type="time" class="form-control" />
      </div>
    </div>
    <div v-if="horaInvalida" class="form-text text-danger">La hora fin debe ser mayor a la hora inicio.</div>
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
