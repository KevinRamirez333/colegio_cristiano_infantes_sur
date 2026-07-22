<script setup lang="ts">
import { reactive, watch } from 'vue';
import AvisoError from '@/components/alertas/AvisoError.vue';
import type { DatosEdicionRol, Rol } from './tipos';
import { cerrarModal } from './utilidadesModal';

const props = withDefaults(
  defineProps<{
    rol: Rol | null;
    guardando?: boolean;
    error?: string | null;
  }>(),
  {
    guardando: false,
    error: null,
  },
);

const emit = defineEmits<{
  guardar: [datos: DatosEdicionRol];
}>();

const form = reactive({
  nombre: '',
  descripcion: '',
});

// Precarga el formulario cada vez que se selecciona un rol distinto para editar.
watch(
  () => props.rol,
  (rol) => {
    form.nombre = rol?.nombre ?? '';
    form.descripcion = rol?.descripcion ?? '';
  },
  { immediate: true },
);

function guardar() {
  if (!props.rol) {
    return;
  }
  emit('guardar', {
    id_rol: props.rol.id_rol,
    nombre: form.nombre,
    descripcion: form.descripcion,
  });
}

function cerrar() {
  cerrarModal('modalEditarRol');
}

defineExpose({ cerrar });
</script>

<template>
  <div class="modal fade" id="modalEditarRol" tabindex="-1" aria-hidden="true">
    <div class="modal-dialog modal-dialog-centered">
      <div class="modal-content">
        <div class="modal-header encabezado-oscuro">
          <h2 class="fuente-marca fs-6 mb-0"><i class="bi bi-pencil-square"></i> Editar Rol</h2>
          <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>
        </div>

        <div class="modal-body">
          <AvisoError :mensaje="error" />

          <div class="mb-3">
            <label class="etiqueta-campo form-label">Nombre <span class="text-danger">*</span></label>
            <input v-model="form.nombre" type="text" class="form-control" placeholder="ej: Administrador" />
          </div>

          <div class="mb-3">
            <label class="etiqueta-campo form-label">Descripción <span class="text-danger">*</span></label>
            <textarea
              v-model="form.descripcion"
              class="form-control"
              rows="3"
              placeholder="Describe brevemente las responsabilidades de este rol"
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
