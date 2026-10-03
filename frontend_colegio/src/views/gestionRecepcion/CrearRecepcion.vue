<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive, ref } from 'vue';
import ModalBase from '@/components/modales/ModalBase.vue';
import CampoAutocompletado from '@/components/camposInformacion/CampoAutocompletado.vue';
import type { CatedraticoDisponible, CatedraticoPorAsignar, CicloDisponible, DatosNuevaRecepcion } from './tipos';
import { cerrarModal } from '@/utils/modal';
import { crearBuscadorListado } from '@/utils/buscadorListado';

const props = withDefaults(
  defineProps<{
    ciclos: CicloDisponible[];
    // Vacío si el usuario no tiene permiso de 'recepcion'/'gestionar-catedraticos':
    // en ese caso puedeAsignarCatedraticos también llega en false y se oculta la sección.
    catalogoCatedraticos: CatedraticoDisponible[];
    puedeAsignarCatedraticos?: boolean;
    guardando?: boolean;
    error?: string | null;
  }>(),
  {
    puedeAsignarCatedraticos: true,
    guardando: false,
    error: null,
  },
);

const emit = defineEmits<{
  guardar: [datos: DatosNuevaRecepcion];
}>();

const form = reactive({
  idCiclo: null as number | null,
  semanaInicio: '',
  semanaFin: '',
});

// Solo puede haber un ciclo escolar activo a la vez (reabrir uno cierra
// automáticamente cualquier otro, ver Gestión de Ciclo Escolar), así que no hace
// falta que el usuario lo elija: se toma directo el único activo del catálogo.
const cicloActivo = computed(() => props.ciclos[0] ?? null);

// Catedráticos agregados en memoria mientras se arma el formulario: todavía no existe
// la semana de recepción, así que no se puede llamar al PUT de asignación (ver
// CatedraticosDeRecepcion.vue). Se guardan junto con la semana al dar "Guardar Semana"
// (ver onGuardarRecepcion en GestionRecepcion.vue, que los asigna uno por uno con el
// id_recepcion ya devuelto por el POST).
const catedraticosSeleccionados = ref<CatedraticoPorAsignar[]>([]);
const turnoNuevo = ref<'entrada' | 'salida' | 'ambos'>('ambos');

const catalogoDisponible = computed(() =>
  props.catalogoCatedraticos.filter(
    (catedratico) => !catedraticosSeleccionados.value.some((c) => c.id_empleado === catedratico.id_empleado),
  ),
);

const {
  textoBuscado: textoCatedraticoBuscado,
  idElegido: idCatedraticoElegido,
  opcionesFiltradas,
  obtenerTexto: obtenerTextoCatedratico,
  limpiar: limpiarBusquedaCatedratico,
} = crearBuscadorListado(
  catalogoDisponible,
  (c) => c.id_empleado,
  (c) => `${c.nombre} ${c.apellido} — #${c.id_empleado}`,
);

function seleccionarCatedratico(opcion: CatedraticoDisponible) {
  textoCatedraticoBuscado.value = obtenerTextoCatedratico(opcion);
}

function agregarCatedratico() {
  const catedratico = catalogoDisponible.value.find((c) => c.id_empleado === idCatedraticoElegido.value);
  if (!catedratico) {
    return;
  }
  catedraticosSeleccionados.value.push({
    id_empleado: catedratico.id_empleado,
    nombre: catedratico.nombre,
    apellido: catedratico.apellido,
    turno: turnoNuevo.value,
  });
  limpiarBusquedaCatedratico();
  turnoNuevo.value = 'ambos';
}

function quitarCatedratico(idEmpleado: number) {
  catedraticosSeleccionados.value = catedraticosSeleccionados.value.filter((c) => c.id_empleado !== idEmpleado);
}

function limpiarFormulario() {
  form.idCiclo = cicloActivo.value?.id_ciclo ?? null;
  form.semanaInicio = '';
  form.semanaFin = '';
  catedraticosSeleccionados.value = [];
  limpiarBusquedaCatedratico();
  turnoNuevo.value = 'ambos';
}

function guardar() {
  emit('guardar', {
    id_ciclo: form.idCiclo,
    semana_inicio: form.semanaInicio,
    semana_fin: form.semanaFin,
    catedraticos: catedraticosSeleccionados.value.map((c) => ({ id_empleado: c.id_empleado, turno: c.turno })),
  });
}

function cerrar() {
  cerrarModal('modalCrearRecepcion');
}

// Limpia los campos cada vez que se abre el modal, para que no arrastre
// los datos de la semana creada en la apertura anterior.
let elementoModal: HTMLElement | null = null;
onMounted(() => {
  elementoModal = document.getElementById('modalCrearRecepcion');
  elementoModal?.addEventListener('show.bs.modal', limpiarFormulario);
});
onUnmounted(() => {
  elementoModal?.removeEventListener('show.bs.modal', limpiarFormulario);
});

defineExpose({ cerrar });
</script>

<template>
  <ModalBase
    id="modalCrearRecepcion"
    icono="bi-door-open"
    titulo="Crear Semana de Recepción"
    tamano="grande"
    texto-guardar="Guardar Semana"
    :error="error"
    :guardando="guardando"
    :deshabilitar-guardar="!cicloActivo"
    @guardar="guardar"
  >
    <div class="row g-3">
      <div class="col-12">
        <label class="etiqueta-campo form-label">Ciclo Escolar</label>
        <p v-if="cicloActivo" class="form-control-plaintext fw-semibold text-dark mb-0">{{ cicloActivo.anio }}</p>
        <p v-else class="text-danger small mb-0">
          No hay un ciclo escolar activo. Ve a Gestión de Ciclo Escolar para activar uno.
        </p>
      </div>

      <div class="col-md-6">
        <label class="etiqueta-campo form-label">Semana Inicio <span class="text-danger">*</span></label>
        <input v-model="form.semanaInicio" type="date" class="form-control" />
      </div>
      <div class="col-md-6">
        <label class="etiqueta-campo form-label">Semana Fin <span class="text-danger">*</span></label>
        <input v-model="form.semanaFin" type="date" class="form-control" />
      </div>
    </div>

    <div v-if="puedeAsignarCatedraticos" class="mt-4">
      <label class="etiqueta-campo form-label">Catedráticos Encargados</label>

      <div class="table-responsive mb-3">
        <table class="table table-sm table-hover align-middle mb-0">
          <thead>
            <tr>
              <th>Catedrático</th>
              <th>Turno</th>
              <th class="text-center">Acciones</th>
            </tr>
          </thead>
          <tbody v-if="catedraticosSeleccionados.length === 0">
            <tr>
              <td colspan="3" class="text-center text-secondary py-3">
                Todavía no agregas ningún catedrático. Es opcional: también puedes hacerlo después desde
                "Catedráticos asignados".
              </td>
            </tr>
          </tbody>
          <tbody v-else>
            <tr v-for="catedratico in catedraticosSeleccionados" :key="catedratico.id_empleado">
              <td class="fw-semibold text-dark">{{ catedratico.nombre }} {{ catedratico.apellido }}</td>
              <td>
                <select v-model="catedratico.turno" class="form-select form-select-sm" style="max-width: 140px">
                  <option value="entrada">Entrada</option>
                  <option value="salida">Salida</option>
                  <option value="ambos">Ambos</option>
                </select>
              </td>
              <td class="text-center">
                <button
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  title="Quitar"
                  @click="quitarCatedratico(catedratico.id_empleado)"
                >
                  <i class="bi bi-slash-circle"></i>
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="agregar-excepcion p-3 rounded-3">
        <h3 class="titulo-seccion mb-2">Agregar catedrático</h3>
        <div class="row g-2 align-items-end">
          <div class="col-12 col-md-6">
            <label class="etiqueta-campo form-label">Catedrático</label>
            <CampoAutocompletado
              v-model="textoCatedraticoBuscado"
              :opciones="opcionesFiltradas"
              :obtener-texto="obtenerTextoCatedratico"
              placeholder="Escribe para buscar un catedrático…"
              ancho-maximo="100%"
              @seleccionar="seleccionarCatedratico"
            />
          </div>
          <div class="col-6 col-md-3">
            <label class="etiqueta-campo form-label">Turno</label>
            <select v-model="turnoNuevo" class="form-select">
              <option value="entrada">Entrada</option>
              <option value="salida">Salida</option>
              <option value="ambos">Ambos</option>
            </select>
          </div>
          <div class="col-6 col-md-3 text-md-end">
            <button
              type="button"
              class="btn btn-primary w-100"
              :disabled="!idCatedraticoElegido"
              @click="agregarCatedratico"
            >
              Agregar
            </button>
          </div>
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

.form-control:focus,
.form-select:focus {
  border-color: var(--bs-primary);
  box-shadow: 0 0 0 0.25rem rgba(var(--bs-primary-rgb), 0.15);
}
</style>
