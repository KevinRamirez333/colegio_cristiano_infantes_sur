<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue';
import AvisoError from '@/components/alertas/AvisoError.vue';
import type {
  DatosAsignarPermisoEspecial,
  DatosDesactivarPermisoEspecial,
  Permiso,
  PermisoEspecialUsuario,
  Usuario,
} from './tipos';
import { cerrarModal } from './utilidadesModal';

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

const formNuevo = reactive({
  idPermiso: null as number | null,
  permitido: true,
});
const textoPermisoBuscado = ref('');

// Solo se puede elegir del catálogo un permiso que el usuario no tenga ya como excepción
// activa. Si tuvo una excepción y quedó inactiva, sigue apareciendo aquí: volver a
// asignarla desde este selector es lo que la reactiva.
const catalogoDisponible = computed(() =>
  props.catalogo.filter(
    (permiso) =>
      permiso.estado === 'activo' &&
      !props.especiales.some((e) => e.id_permiso === permiso.id_permiso && e.estado === 'activo'),
  ),
);

// Una excepción inactiva ya no aplica (equivale a revocada) y no tiene ninguna
// acción posible desde esta tabla, así que se oculta. Para volver a otorgarla se
// reasigna desde "Agregar excepción" (ver catalogoDisponible arriba).
const especialesActivos = computed(() => props.especiales.filter((e) => e.estado === 'activo'));

// El <input> con <datalist> deja escribir y filtrar entre muchos permisos sin
// necesidad de un componente de búsqueda propio. Cuando el texto coincide
// exactamente con una opción de la lista (el usuario la escribió o la eligió
// del desplegable nativo), se resuelve el id_permiso correspondiente.
function textoDePermiso(permiso: Permiso) {
  return `${permiso.codigo} — ${permiso.nombre}`;
}

watch(textoPermisoBuscado, (texto) => {
  const permiso = catalogoDisponible.value.find((p) => textoDePermiso(p) === texto);
  formNuevo.idPermiso = permiso ? permiso.id_permiso : null;
});

function asignar() {
  if (!props.usuario || !formNuevo.idPermiso) {
    return;
  }
  emit('asignar', {
    id_usuario: props.usuario.id_usuario,
    id_permiso: formNuevo.idPermiso,
    permitido: formNuevo.permitido,
  });
  formNuevo.idPermiso = null;
  formNuevo.permitido = true;
  textoPermisoBuscado.value = '';
}

function desactivar(idPermiso: number) {
  if (!props.usuario) {
    return;
  }
  emit('desactivar', { id_usuario: props.usuario.id_usuario, id_permiso: idPermiso });
}

function cerrar() {
  cerrarModal('modalPermisosEspecialesUsuario');
}

defineExpose({ cerrar });
</script>

<template>
  <div class="modal fade" id="modalPermisosEspecialesUsuario" tabindex="-1" aria-hidden="true">
    <div class="modal-dialog modal-dialog-centered modal-lg">
      <div class="modal-content">
        <div class="modal-header encabezado-oscuro">
          <h2 class="fuente-marca fs-6 mb-0"><i class="bi bi-shield-lock me-2"></i>Permisos Especiales del Usuario</h2>
          <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>
        </div>
        <div class="modal-body">
          <AvisoError :mensaje="error" />

          <div class="mb-3">
            <label class="etiqueta-campo form-label">Usuario</label>
            <p class="form-control-plaintext fw-semibold text-dark mb-0">
              {{ usuario?.nombre_usuario }} ({{ usuario?.nombre }} {{ usuario?.apellido }})
            </p>
          </div>

          <div v-if="cargando" class="text-center text-secondary py-4">Cargando permisos especiales…</div>
          <template v-else>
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
                      Este usuario no tiene excepciones de permisos.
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
                        :disabled="idDesactivando === permiso.id_permiso"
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
              <h3 class="titulo-seccion mb-2">Agregar excepción</h3>
              <div class="row g-2 align-items-end">
                <div class="col-12 col-md-5">
                  <label class="etiqueta-campo form-label">Permiso</label>
                  <input
                    v-model="textoPermisoBuscado"
                    list="listaPermisosDisponibles"
                    type="text"
                    class="form-control"
                    placeholder="Escribe para buscar un permiso…"
                    autocomplete="off"
                  />
                  <datalist id="listaPermisosDisponibles">
                    <option
                      v-for="permiso in catalogoDisponible"
                      :key="permiso.id_permiso"
                      :value="`${permiso.codigo} — ${permiso.nombre}`"
                    />
                  </datalist>
                </div>
                <div class="col-8 col-md-4">
                  <div class="form-check form-switch">
                    <input
                      id="switchPermitido"
                      v-model="formNuevo.permitido"
                      class="form-check-input"
                      type="checkbox"
                      role="switch"
                    />
                    <label class="form-check-label small" for="switchPermitido">
                      {{ formNuevo.permitido ? '¿Permitido? Sí (otorga)' : '¿Permitido? No (revoca)' }}
                    </label>
                  </div>
                </div>
                <div class="col-4 col-md-3 text-md-end">
                  <button
                    type="button"
                    class="btn btn-primary w-100"
                    :disabled="!formNuevo.idPermiso || guardando"
                    @click="asignar"
                  >
                    {{ guardando ? 'Asignando…' : 'Asignar' }}
                  </button>
                </div>
              </div>
            </div>
          </template>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-outline-secondary" data-bs-dismiss="modal">Cerrar</button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* Hereda los tokens --bs-primary / --bs-dark / --bs-warning remapeados en gestionUsuarios.vue
   (este modal siempre se monta dentro de .pagina-usuarios). Solo se redeclaran aquí las reglas
   que Bootstrap resuelve por componente y que el aislamiento de <style scoped> no deja heredar. */
.fuente-marca {
  font-family: Merriweather, Georgia, serif;
}

.encabezado-oscuro {
  background: var(--bs-dark);
  color: #fff;
  border-bottom: 3px solid var(--bs-warning);
}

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
