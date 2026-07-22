<script setup lang="ts">
import { reactive, watch } from 'vue';
import AvisoError from '@/components/alertas/AvisoError.vue';
import type { DatosEdicionPermiso, Permiso } from './tipos';
import { cerrarModal } from './utilidadesModal';

const props = withDefaults(
  defineProps<{
    permiso: Permiso | null;
    guardando?: boolean;
    error?: string | null;
  }>(),
  {
    guardando: false,
    error: null,
  },
);

const emit = defineEmits<{
  guardar: [datos: DatosEdicionPermiso];
}>();

const form = reactive({
  modulo: '',
  accion: '',
  nombre: '',
  descripcion: '',
});

// Precarga el formulario cada vez que se selecciona un permiso distinto para editar.
watch(
  () => props.permiso,
  (permiso) => {
    form.modulo = permiso?.modulo ?? '';
    form.accion = permiso?.accion ?? '';
    form.nombre = permiso?.nombre ?? '';
    form.descripcion = permiso?.descripcion ?? '';
  },
  { immediate: true },
);

function guardar() {
  if (!props.permiso) {
    return;
  }
  emit('guardar', {
    id_permiso: props.permiso.id_permiso,
    modulo: form.modulo,
    accion: form.accion,
    nombre: form.nombre,
    descripcion: form.descripcion,
  });
}

function cerrar() {
  cerrarModal('modalEditarPermiso');
}

defineExpose({ cerrar });
</script>

<template>
  <div class="modal fade" id="modalEditarPermiso" tabindex="-1" aria-hidden="true">
    <div class="modal-dialog modal-dialog-centered">
      <div class="modal-content">
        <div class="modal-header encabezado-oscuro">
          <h2 class="fuente-marca fs-6 mb-0"><i class="bi bi-pencil-square"></i> Editar Permiso</h2>
          <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>
        </div>

        <div class="modal-body">
          <AvisoError :mensaje="error" />

          <div class="mb-3">
            <label class="etiqueta-campo form-label">Código</label>
            <input :value="permiso?.codigo" type="text" class="form-control" disabled />
          </div>

          <div class="row g-2">
            <div class="col-6 mb-3">
              <label class="etiqueta-campo form-label">Módulo <span class="text-danger">*</span></label>
              <input v-model="form.modulo" type="text" class="form-control" placeholder="ej: usuarios" />
            </div>
            <div class="col-6 mb-3">
              <label class="etiqueta-campo form-label">Acción <span class="text-danger">*</span></label>
              <input v-model="form.accion" type="text" class="form-control" placeholder="ej: crear" />
            </div>
          </div>

          <div class="mb-3">
            <label class="etiqueta-campo form-label">Nombre <span class="text-danger">*</span></label>
            <input v-model="form.nombre" type="text" class="form-control" placeholder="ej: Crear Usuarios" />
          </div>

          <div class="mb-3">
            <label class="etiqueta-campo form-label">Descripción</label>
            <textarea
              v-model="form.descripcion"
              class="form-control"
              rows="3"
              placeholder="Describe brevemente qué permite hacer este permiso"
            ></textarea>
          </div>
        </div>

        <div class="modal-footer">
          <button type="button" class="btn btn-outline-secondary" data-bs-dismiss="modal" :disabled="guardando">
            Cancelar
          </button>
          <button type="button" class="btn btn-primary" :disabled="guardando" @click="guardar">
            {{ guardando ? 'Guardando…' : 'Guardar Cambios' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* Hereda los tokens --bs-primary / --bs-dark / --bs-warning remapeados en GestionPermiso.vue
   (este modal siempre se monta dentro de .pagina-permisos). Solo se redeclaran aquí las reglas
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
