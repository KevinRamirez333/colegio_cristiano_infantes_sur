<script setup lang="ts">
import { computed, ref } from 'vue';
import ModalBase from '@/components/modales/ModalBase.vue';
import type {
  CatedraticoDisponible,
  DatosAsignarCatedratico,
  DatosDesvincularCatedratico,
  DetalleRecepcion,
  RecepcionSemanal,
} from './tipos';
import { cerrarModal } from '@/utils/modal';
import { crearBuscadorListado } from '@/utils/buscadorListado';
import { formatearFecha } from '@/utils/formatearFecha';

const props = withDefaults(
  defineProps<{
    recepcion: RecepcionSemanal | null;
    catalogo: CatedraticoDisponible[];
    vinculados: DetalleRecepcion[];
    cargando?: boolean;
    guardando?: boolean;
    idDesactivando?: number | null;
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
  asignar: [datos: DatosAsignarCatedratico];
  desactivar: [datos: DatosDesvincularCatedratico];
}>();

const turnoNuevo = ref<'entrada' | 'salida' | 'ambos'>('ambos');

// El catálogo (/catedraticos/selector) ya viene filtrado a catedráticos activos. Solo
// falta excluir los que la semana ya tenga vinculados. Si tuvo un vínculo y quedó
// inactivo, sigue apareciendo aquí: volver a elegirlo desde este selector es lo que lo
// reactiva (con el turno que se elija).
const catalogoDisponible = computed(() =>
  props.catalogo.filter(
    (catedratico) =>
      !props.vinculados.some((v) => v.id_empleado === catedratico.id_empleado && v.estado === 'activo'),
  ),
);

// Un vínculo inactivo ya no aplica (equivale a desvinculado) y no tiene ninguna acción
// posible desde esta tabla, así que se oculta. Para volver a vincularlo se reasigna
// desde "Asignar catedrático" (ver catalogoDisponible arriba).
const vinculadosActivos = computed(() => props.vinculados.filter((v) => v.estado === 'activo'));

const {
  textoBuscado: textoCatedraticoBuscado,
  idElegido: idCatedraticoElegido,
  opcionesFiltradas,
  obtenerTexto,
  limpiar: limpiarBusquedaCatedratico,
} = crearBuscadorListado(
  catalogoDisponible,
  (c) => c.id_empleado,
  (c) => `${c.nombre} ${c.apellido} — #${c.id_empleado}`,
);

function asignar() {
  if (!props.recepcion || !idCatedraticoElegido.value) {
    return;
  }
  emit('asignar', {
    id_recepcion: props.recepcion.id_recepcion,
    id_empleado: idCatedraticoElegido.value,
    turno: turnoNuevo.value,
  });
  limpiarBusquedaCatedratico();
  turnoNuevo.value = 'ambos';
}

// Cambiar el turno de un catedrático ya vinculado reutiliza el mismo PUT de
// asignación: el backend actualiza la fila existente en vez de duplicarla, gracias
// al UNIQUE(id_recepcion, id_empleado) de detalle_recepcion.
function cambiarTurno(detalle: DetalleRecepcion, evento: Event) {
  if (!props.recepcion) {
    return;
  }
  const turno = (evento.target as HTMLSelectElement).value as 'entrada' | 'salida' | 'ambos';
  emit('asignar', {
    id_recepcion: props.recepcion.id_recepcion,
    id_empleado: detalle.id_empleado,
    turno,
  });
}

function desactivar(idEmpleado: number) {
  if (!props.recepcion) {
    return;
  }
  emit('desactivar', { id_recepcion: props.recepcion.id_recepcion, id_empleado: idEmpleado });
}

function cerrar() {
  cerrarModal('modalCatedraticosDeRecepcion');
}

defineExpose({ cerrar });
</script>

<template>
  <ModalBase
    id="modalCatedraticosDeRecepcion"
    icono="bi-people"
    titulo="Catedráticos de la Semana de Recepción"
    tamano="grande"
    :error="error"
    ocultar-accion-guardar
  >
    <div class="mb-3">
      <label class="etiqueta-campo form-label">Fecha</label>
      <p class="form-control-plaintext fw-semibold text-dark mb-0">
        {{ formatearFecha(recepcion?.semana_inicio ?? '') }} - {{ formatearFecha(recepcion?.semana_fin ?? '') }}
      </p>
    </div>

    <div v-if="cargando" class="text-center text-secondary py-4">Cargando catedráticos asignados…</div>
    <template v-else>
      <div class="table-responsive mb-4">
        <table class="table table-sm table-hover align-middle mb-0">
          <thead>
            <tr>
              <th>Catedrático</th>
              <th>Turno</th>
              <th class="text-center">Acciones</th>
            </tr>
          </thead>
          <tbody v-if="vinculadosActivos.length === 0">
            <tr>
              <td colspan="3" class="text-center text-secondary py-3">
                Esta semana no tiene catedráticos asignados.
              </td>
            </tr>
          </tbody>
          <tbody v-else>
            <tr v-for="detalle in vinculadosActivos" :key="detalle.id_empleado">
              <td class="fw-semibold text-dark">{{ detalle.nombreCatedratico }} {{ detalle.apellidoCatedratico }}</td>
              <td>
                <select
                  class="form-select form-select-sm"
                  style="max-width: 140px"
                  :value="detalle.turno"
                  :disabled="guardando"
                  @change="cambiarTurno(detalle, $event)"
                >
                  <option value="entrada">Entrada</option>
                  <option value="salida">Salida</option>
                  <option value="ambos">Ambos</option>
                </select>
              </td>
              <td class="text-center">
                <button
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  title="Desvincular"
                  :disabled="idDesactivando === detalle.id_empleado"
                  @click="desactivar(detalle.id_empleado)"
                >
                  <i class="bi bi-slash-circle"></i>
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="agregar-excepcion p-3 rounded-3">
        <h3 class="titulo-seccion mb-2">Asignar catedrático</h3>
        <div class="row g-2 align-items-end">
          <div class="col-12 col-md-6">
            <label class="etiqueta-campo form-label">Catedrático</label>
            <input
              v-model="textoCatedraticoBuscado"
              list="listaCatedraticosDisponibles"
              type="text"
              class="form-control"
              placeholder="Escribe para buscar un catedrático…"
              autocomplete="off"
            />
            <datalist id="listaCatedraticosDisponibles">
              <option v-for="catedratico in opcionesFiltradas" :key="catedratico.id_empleado" :value="obtenerTexto(catedratico)" />
            </datalist>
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
              :disabled="!idCatedraticoElegido || guardando"
              @click="asignar"
            >
              {{ guardando ? 'Asignando…' : 'Asignar' }}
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
   los usa dentro del cuerpo (botones "Asignar" y "Desvincular"), no en el footer. */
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
