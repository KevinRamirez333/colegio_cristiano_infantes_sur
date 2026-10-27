<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue';
import ModalBase from '@/components/modales/ModalBase.vue';
import type {
  DatosAsignarPermisoEspecial,
  DatosDesactivarPermisoEspecial,
  Permiso,
  PermisoEspecialUsuario,
  Usuario,
} from './tipos';
import { cerrarModal } from '@/utils/modal';
import { crearBuscadorListado } from '@/utils/buscadorListado';
import CampoAutocompletado from '@/components/camposInformacion/CampoAutocompletado.vue';

const props = withDefaults(
  defineProps<{
    usuario: Usuario | null;
    catalogo: Permiso[];
    especiales: PermisoEspecialUsuario[];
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
  asignar: [datos: DatosAsignarPermisoEspecial];
  desactivar: [datos: DatosDesactivarPermisoEspecial];
}>();

// El catálogo ya viene filtrado a permisos activos (GET /permisos/selector). Solo se
// excluye uno que el usuario ya tenga como excepción activa. Si tuvo una excepción y
// quedó inactiva, sigue apareciendo aquí: volver a asignarla desde este selector es lo
// que la reactiva.
const catalogoDisponible = computed(() =>
  props.catalogo.filter(
    (permiso) => !props.especiales.some((e) => e.id_permiso === permiso.id_permiso && e.estado === 'activo'),
  ),
);

// Una excepción inactiva ya no aplica (equivale a revocada) y no tiene ninguna
// acción posible desde esta tabla, así que se oculta. Para volver a otorgarla se
// reasigna desde "Agregar permiso especial" (ver catalogoDisponible arriba).
const especialesActivos = computed(() => props.especiales.filter((e) => e.estado === 'activo'));

// El CampoAutocompletado deja escribir y filtrar entre muchos permisos sin
// necesidad de un componente de búsqueda propio. Cuando el texto coincide
// exactamente con una opción de la lista (el usuario la escribió o la eligió
// del listado), se resuelve el id_permiso correspondiente.
function textoDePermiso(permiso: Permiso) {
  return `${permiso.codigo} — ${permiso.nombre}`;
}

const {
  textoBuscado: textoPermisoBuscado,
  idElegido: idPermisoElegido,
  opcionesFiltradas,
  limpiar: limpiarBusquedaPermiso,
} = crearBuscadorListado(catalogoDisponible, (p) => p.id_permiso, textoDePermiso);

// Motivo compartido por las dos acciones (otorgar y revocar un permiso especial): ambas
// exigen justificarse. Se limpia después de cada cambio y cada vez que se abre el modal.
const motivoDelCambio = ref('');

function asignar() {
  if (!props.usuario || !idPermisoElegido.value || !motivoDelCambio.value.trim()) {
    return;
  }
  // Agregar una excepción siempre otorga (permitido=true) — decisión explícita del
  // usuario: este formulario ya no ofrece crear una excepción que revoque un permiso
  // que el rol sí da, solo agregar permisos extra fuera del rol.
  emit('asignar', {
    id_usuario: props.usuario.id_usuario,
    id_permiso: idPermisoElegido.value,
    permitido: true,
    motivo: motivoDelCambio.value.trim(),
  });
  limpiarBusquedaPermiso();
  motivoDelCambio.value = '';
}

function desactivar(idPermiso: number) {
  if (!props.usuario || !motivoDelCambio.value.trim()) {
    return;
  }
  emit('desactivar', {
    id_usuario: props.usuario.id_usuario,
    id_permiso: idPermiso,
    motivo: motivoDelCambio.value.trim(),
  });
  motivoDelCambio.value = '';
}

function limpiarFormulario() {
  limpiarBusquedaPermiso();
  motivoDelCambio.value = '';
}

function cerrar() {
  cerrarModal('modalPermisosEspecialesUsuario');
}

// Sin esto, el texto buscado quedaba escrito la próxima vez que se abriera el modal
// (Cancelar y la "X" cierran vía data-bs-dismiss, sin pasar por cerrar()).
let elementoModal: HTMLElement | null = null;
onMounted(() => {
  elementoModal = document.getElementById('modalPermisosEspecialesUsuario');
  elementoModal?.addEventListener('show.bs.modal', limpiarFormulario);
});
onUnmounted(() => {
  elementoModal?.removeEventListener('show.bs.modal', limpiarFormulario);
});

defineExpose({ cerrar });
</script>

<template>
  <ModalBase
    id="modalPermisosEspecialesUsuario"
    icono="bi-shield-lock"
    titulo="Permisos Especiales del Usuario"
    tamano="grande"
    :error="error"
    ocultar-accion-guardar
  >
    <div class="mb-3">
      <label class="etiqueta-campo form-label">Usuario</label>
      <p class="form-control-plaintext fw-semibold text-dark mb-0">
        {{ usuario?.nombre_usuario }} ({{ usuario?.nombre }} {{ usuario?.apellido }})
      </p>
    </div>

    <div v-if="cargando" class="text-center text-secondary py-4">Cargando permisos especiales…</div>
    <template v-else>
      <div class="mb-3">
        <label class="etiqueta-campo form-label">Motivo del cambio <span class="text-danger">*</span></label>
        <input
          v-model="motivoDelCambio"
          type="text"
          class="form-control"
          maxlength="500"
          placeholder="Ej. cubrirá temporalmente las funciones de caja"
          autocomplete="off"
        />
        <div class="form-text">
          Obligatorio para otorgar o revocar un permiso. Queda registro de este motivo y de quién hizo el cambio.
        </div>
      </div>

      <div class="table-responsive mb-4">
        <table class="table table-sm table-hover align-middle mb-0">
          <thead>
            <tr>
              <th>Código</th>
              <th>Acción</th>
              <th>Permitido</th>
              <th class="text-center">Acciones</th>
            </tr>
          </thead>
          <tbody v-if="especialesActivos.length === 0">
            <tr>
              <td colspan="4" class="text-center text-secondary py-3">
                Este usuario no tiene permisos especiales asignados.
              </td>
            </tr>
          </tbody>
          <tbody v-else>
            <tr v-for="permiso in especialesActivos" :key="permiso.id_permiso">
              <td><code class="codigo-permiso">{{ permiso.codigo }}</code></td>
              <td>{{ permiso.accion }}</td>
              <td>
                <span
                  class="badge rounded-pill"
                  :class="permiso.permitido ? 'bg-success-subtle text-success' : 'bg-danger-subtle text-danger'"
                >
                  {{ permiso.permitido ? 'OTORGADO' : 'REVOCADO' }}
                </span>
              </td>
              <td class="text-center">
                <button
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  title="Revocar"
                  :disabled="idDesactivando === permiso.id_permiso || !motivoDelCambio.trim()"
                  @click="desactivar(permiso.id_permiso)"
                >
                  <i class="bi bi-slash-circle"></i>
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="agregar-excepcion p-3 rounded-3">
        <h3 class="titulo-seccion mb-2">Agregar permiso especial</h3>
        <div class="row g-2 align-items-end">
          <div class="col-8 col-md-9">
            <CampoAutocompletado
              v-model="textoPermisoBuscado"
              :opciones="opcionesFiltradas"
              :obtener-texto="textoDePermiso"
              placeholder="Escribe para buscar un permiso…"
              @seleccionar="textoPermisoBuscado = textoDePermiso($event)"
            />
          </div>
          <div class="col-4 col-md-3 text-md-end">
            <button
              type="button"
              class="btn btn-primary w-100"
              :disabled="!idPermisoElegido || guardando || !motivoDelCambio.trim()"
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
   los usa dentro del cuerpo (botones "Asignar" y "Revocar"), no en el footer. */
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

.codigo-permiso {
  color: var(--bs-primary);
}

.form-check-input:checked {
  background-color: var(--bs-primary);
  border-color: var(--bs-primary);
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
