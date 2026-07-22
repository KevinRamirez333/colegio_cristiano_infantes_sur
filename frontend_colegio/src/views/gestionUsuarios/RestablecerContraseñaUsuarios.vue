<script setup lang="ts">
import { reactive, watch } from 'vue';
import AvisoError from '@/components/alertas/AvisoError.vue';
import type { DatosRestablecerContrasena, Usuario } from './tipos';
import { cerrarModal } from './utilidadesModal';

const props = withDefaults(
  defineProps<{
    usuario: Usuario | null;
    guardando?: boolean;
    error?: string | null;
  }>(),
  {
    guardando: false,
    error: null,
  },
);

const emit = defineEmits<{
  guardar: [datos: DatosRestablecerContrasena];
}>();

const form = reactive({
  password: '',
});

// Limpia la contraseña escrita cada vez que se selecciona un usuario distinto.
watch(
  () => props.usuario,
  () => {
    form.password = '';
  },
);

function guardar() {
  if (!props.usuario) {
    return;
  }
  emit('guardar', {
    id_usuario: props.usuario.id_usuario,
    password: form.password,
  });
}

function cerrar() {
  cerrarModal('modalRestablecerContrasena');
  form.password = '';
}

defineExpose({ cerrar });
</script>

<template>
  <div class="modal fade" id="modalRestablecerContrasena" tabindex="-1" aria-hidden="true">
    <div class="modal-dialog modal-dialog-centered">
      <div class="modal-content">
        <div class="modal-header encabezado-oscuro">
          <h2 class="fuente-marca fs-6 mb-0"><i class="bi bi-key me-2"></i>Restablecer Contraseña</h2>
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
          <div>
            <label class="etiqueta-campo form-label">Nueva Contraseña</label>
            <input
              v-model="form.password"
              type="password"
              class="form-control"
              placeholder="Nueva contraseña (mínimo 6 caracteres)"
            />
          </div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-outline-secondary" data-bs-dismiss="modal" :disabled="guardando">
            Cancelar
          </button>
          <button type="button" class="btn btn-primary" :disabled="guardando" @click="guardar">
            {{ guardando ? 'Actualizando…' : 'Actualizar Contraseña' }}
          </button>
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
