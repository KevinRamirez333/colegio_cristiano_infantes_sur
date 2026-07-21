<script setup lang="ts">
import { reactive, ref } from 'vue';
import type { DatosCambiarPassword } from './tipos';
import { cerrarModal } from './utilidadesModal';

const props = withDefaults(
  defineProps<{
    nombreUsuario?: string | null;
    guardando?: boolean;
    error?: string | null;
  }>(),
  {
    nombreUsuario: null,
    guardando: false,
    error: null,
  },
);

const emit = defineEmits<{
  guardar: [datos: DatosCambiarPassword];
}>();

const form = reactive({
  passwordActual: '',
  passwordNueva: '',
  passwordConfirmar: '',
});
const errorLocal = ref<string | null>(null);

function limpiarFormulario() {
  form.passwordActual = '';
  form.passwordNueva = '';
  form.passwordConfirmar = '';
  errorLocal.value = null;
}

function guardar() {
  errorLocal.value = null;

  if (!props.nombreUsuario) {
    return;
  }
  if (form.passwordNueva.length < 6) {
    errorLocal.value = 'La nueva contraseña debe tener al menos 6 caracteres';
    return;
  }
  if (form.passwordNueva !== form.passwordConfirmar) {
    errorLocal.value = 'La confirmación no coincide con la nueva contraseña';
    return;
  }

  emit('guardar', {
    passwordActual: form.passwordActual,
    passwordNueva: form.passwordNueva,
  });
}

function cerrar() {
  cerrarModal('modalCambiarContrasenaUsuario');
  limpiarFormulario();
}

defineExpose({ cerrar });
</script>

<template>
  <div class="modal fade" id="modalCambiarContrasenaUsuario" tabindex="-1" aria-hidden="true">
    <div class="modal-dialog modal-dialog-centered">
      <div class="modal-content">
        <div class="modal-header encabezado-oscuro">
          <h2 class="fuente-marca fs-6 mb-0"><i class="bi bi-key me-2"></i>Cambiar Contraseña</h2>
          <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>
        </div>
        <div class="modal-body">
          <div v-if="errorLocal || error" class="alert alert-danger py-2 small">
            {{ errorLocal ?? error }}
          </div>

          <div class="mb-3">
            <label class="etiqueta-campo form-label">Usuario</label>
            <p class="form-control-plaintext fw-semibold text-dark mb-0">{{ nombreUsuario }}</p>
          </div>
          <div class="mb-3">
            <label class="etiqueta-campo form-label">Contraseña Actual</label>
            <input
              v-model="form.passwordActual"
              type="password"
              class="form-control"
              placeholder="Tu contraseña actual"
            />
          </div>
          <div class="mb-3">
            <label class="etiqueta-campo form-label">Nueva Contraseña</label>
            <input
              v-model="form.passwordNueva"
              type="password"
              class="form-control"
              placeholder="Mínimo 6 caracteres"
            />
          </div>
          <div>
            <label class="etiqueta-campo form-label">Confirmar Nueva Contraseña</label>
            <input
              v-model="form.passwordConfirmar"
              type="password"
              class="form-control"
              placeholder="Repite la nueva contraseña"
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
/* Este modal se monta en menu.vue, fuera de .pagina-usuarios, así que los tokens
   --bs-primary / --bs-dark / --bs-warning se declaran aquí con la misma paleta
   institucional en vez de heredarlos. */
.fuente-marca {
  font-family: Merriweather, Georgia, serif;
}

.encabezado-oscuro {
  background: #1b3a6b;
  color: #fff;
  border-bottom: 3px solid #c8991a;
}

.etiqueta-campo {
  font-size: 0.76rem;
  font-weight: 600;
  color: #1b3a6b;
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.btn-primary {
  --bs-btn-bg: #254e94;
  --bs-btn-border-color: #254e94;
  --bs-btn-hover-bg: #1b3a6b;
  --bs-btn-hover-border-color: #1b3a6b;
}

.btn-outline-secondary {
  --bs-btn-color: #1b3a6b;
  --bs-btn-hover-bg: #1b3a6b;
  --bs-btn-hover-border-color: #1b3a6b;
}

.form-control:focus {
  border-color: #254e94;
  box-shadow: 0 0 0 0.25rem rgba(37, 78, 148, 0.15);
}
</style>
