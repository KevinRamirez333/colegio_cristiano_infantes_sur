<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import AvisoError from '@/components/alertas/AvisoError.vue';
import type { DatosPermisosRol, Permiso, Rol } from './tipos';
import { cerrarModal } from './utilidadesModal';

const props = withDefaults(
  defineProps<{
    rol: Rol | null;
    catalogo: Permiso[];
    asignados: Permiso[];
    cargando?: boolean;
    guardando?: boolean;
    error?: string | null;
  }>(),
  {
    cargando: false,
    guardando: false,
    error: null,
  },
);

const emit = defineEmits<{
  guardar: [datos: DatosPermisosRol];
}>();

const seleccionados = ref<Set<number>>(new Set());

// Cada vez que se cargan los permisos ya asignados de un rol (al abrir el modal), se
// reinicia la selección con esos ids. El PUT manda el arreglo completo, así que la
// selección debe partir exactamente de lo que ya tiene el rol en el backend.
watch(
  () => props.asignados,
  (nuevos) => {
    seleccionados.value = new Set(nuevos.map((permiso) => permiso.id_permiso));
  },
);

const grupos = computed(() => {
  const mapa = new Map<string, Permiso[]>();
  for (const permiso of props.catalogo) {
    if (permiso.estado === 'inactivo') continue;
    if (!mapa.has(permiso.modulo)) mapa.set(permiso.modulo, []);
    mapa.get(permiso.modulo)!.push(permiso);
  }
  return Array.from(mapa.entries()).map(([modulo, permisos]) => ({ modulo, permisos }));
});

function estaSeleccionado(idPermiso: number) {
  return seleccionados.value.has(idPermiso);
}

function alternar(idPermiso: number) {
  const copia = new Set(seleccionados.value);
  if (copia.has(idPermiso)) {
    copia.delete(idPermiso);
  } else {
    copia.add(idPermiso);
  }
  seleccionados.value = copia;
}

function guardar() {
  if (!props.rol) {
    return;
  }
  emit('guardar', {
    id_rol: props.rol.id_rol,
    idsPermiso: Array.from(seleccionados.value),
  });
}

function cerrar() {
  cerrarModal('modalPermisosRol');
}

defineExpose({ cerrar });
</script>

<template>
  <div class="modal fade" id="modalPermisosRol" tabindex="-1" aria-hidden="true">
    <div class="modal-dialog modal-dialog-centered modal-lg">
      <div class="modal-content">
        <div class="modal-header encabezado-oscuro">
          <h2 class="fuente-marca fs-6 mb-0"><i class="bi bi-shield-lock me-2"></i>Permisos del Rol</h2>
          <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>
        </div>
        <div class="modal-body">
          <AvisoError :mensaje="error" />

          <div class="mb-3">
            <label class="etiqueta-campo form-label">Rol</label>
            <p class="form-control-plaintext fw-semibold text-dark mb-0">{{ rol?.nombre }}</p>
          </div>

          <div v-if="cargando" class="text-center text-secondary py-4">Cargando permisos…</div>
          <div v-else-if="grupos.length === 0" class="text-center text-secondary py-4">
            No hay permisos activos en el catálogo.
          </div>
          <div v-else>
            <div v-for="grupo in grupos" :key="grupo.modulo" class="mb-3">
              <h3 class="titulo-modulo mb-2">{{ grupo.modulo }}</h3>
              <div class="row row-cols-1 row-cols-md-2 g-2">
                <div class="col" v-for="permiso in grupo.permisos" :key="permiso.id_permiso">
                  <div class="form-check">
                    <input
                      :id="`permiso-rol-${permiso.id_permiso}`"
                      class="form-check-input"
                      type="checkbox"
                      :checked="estaSeleccionado(permiso.id_permiso)"
                      @change="alternar(permiso.id_permiso)"
                    />
                    <label class="form-check-label" :for="`permiso-rol-${permiso.id_permiso}`">
                      {{ permiso.accion }}
                      <code class="d-block codigo-permiso">{{ permiso.codigo }}</code>
                    </label>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-outline-secondary" data-bs-dismiss="modal" :disabled="guardando">
            Cancelar
          </button>
          <button type="button" class="btn btn-primary" :disabled="guardando || cargando" @click="guardar">
            {{ guardando ? 'Guardando…' : 'Guardar Permisos' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* Hereda los tokens --bs-primary / --bs-dark / --bs-warning remapeados en GestionRol.vue
   (este modal siempre se monta dentro de .pagina-roles). Solo se redeclaran aquí las reglas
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

.titulo-modulo {
  font-size: 0.82rem;
  font-weight: 700;
  color: var(--bs-dark);
  text-transform: uppercase;
  letter-spacing: 0.04em;
  border-bottom: 1px solid var(--bs-primary-border-subtle);
  padding-bottom: 0.25rem;
}

.codigo-permiso {
  color: var(--bs-primary);
  font-size: 0.72rem;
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

.form-control:focus {
  border-color: var(--bs-primary);
  box-shadow: 0 0 0 0.25rem rgba(var(--bs-primary-rgb), 0.15);
}
</style>
