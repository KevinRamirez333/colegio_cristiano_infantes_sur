<script setup lang="ts">
import { onMounted, onUnmounted, reactive } from 'vue';
import AvisoError from '@/components/alertas/AvisoError.vue';
import type { DatosNuevoPermiso } from './tipos';
import { cerrarModal } from './utilidadesModal';

withDefaults(
  defineProps<{
    guardando?: boolean;
    error?: string | null;
  }>(),
  {
    guardando: false,
    error: null,
  },
);

const emit = defineEmits<{
  guardar: [datos: DatosNuevoPermiso];
}>();

const form = reactive({
  codigo: '',
  modulo: '',
  accion: '',
  nombre: '',
  descripcion: '',
});

function limpiarFormulario() {
  form.codigo = '';
  form.modulo = '';
  form.accion = '';
  form.nombre = '';
  form.descripcion = '';
}

function guardar() {
  emit('guardar', {
    codigo: form.codigo,
    modulo: form.modulo,
    accion: form.accion,
    nombre: form.nombre,
    descripcion: form.descripcion,
  });
}

function cerrar() {
  cerrarModal('modalCrearPermiso');
}

// Limpia los campos cada vez que se abre el modal, para que no arrastre
// los datos del permiso creado en la apertura anterior.
let elementoModal: HTMLElement | null = null;
onMounted(() => {
  elementoModal = document.getElementById('modalCrearPermiso');
  elementoModal?.addEventListener('show.bs.modal', limpiarFormulario);
});
onUnmounted(() => {
  elementoModal?.removeEventListener('show.bs.modal', limpiarFormulario);
});

defineExpose({ cerrar });
</script>

<template>
  <div class="modal fade" id="modalCrearPermiso" tabindex="-1" aria-hidden="true">
    <div class="modal-dialog modal-dialog-centered">
      <div class="modal-content">
        <div class="modal-header encabezado-oscuro">
          <h2 class="fuente-marca fs-6 mb-0"><i class="bi bi-key"></i> Crear Nuevo Permiso</h2>
          <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>
        </div>

        <div class="modal-body">
          <AvisoError :mensaje="error" />

          <div class="mb-3">
            <label class="etiqueta-campo form-label">Código <span class="text-danger">*</span></label>
            <input v-model="form.codigo" type="text" class="form-control" placeholder="ej: usuarios.crear" />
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
            {{ guardando ? 'Guardando…' : 'Guardar Permiso' }}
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
