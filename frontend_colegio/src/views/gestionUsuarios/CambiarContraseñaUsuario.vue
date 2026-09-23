<script setup lang="ts">
import { onMounted, onUnmounted, reactive, ref } from 'vue';
import ModalBase from '@/components/modales/ModalBase.vue';
import type { DatosCambiarPassword } from './tipos';
import { cerrarModal } from '@/utils/modal';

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
  if (form.passwordNueva.length < 12) {
    errorLocal.value = 'La nueva contraseña debe tener al menos 12 caracteres';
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
}

// Cancelar y la "X" cierran el modal vía data-bs-dismiss (nativo de Bootstrap), sin pasar
// por cerrar(): si el formulario solo se limpiaba ahí, un cierre así (o tras un error)
// dejaba los datos escritos la próxima vez que se abriera. Se limpia al abrir en su lugar.
let elementoModal: HTMLElement | null = null;
onMounted(() => {
  elementoModal = document.getElementById('modalCambiarContrasenaUsuario');
  elementoModal?.addEventListener('show.bs.modal', limpiarFormulario);
});
onUnmounted(() => {
  elementoModal?.removeEventListener('show.bs.modal', limpiarFormulario);
});

defineExpose({ cerrar });
</script>

<template>
  <ModalBase
    id="modalCambiarContrasenaUsuario"
    icono="bi-key"
    titulo="Cambiar Contraseña"
    texto-guardar="Actualizar Contraseña"
    texto-guardando="Actualizando…"
    :error="errorLocal ?? error"
    :guardando="guardando"
    @guardar="guardar"
  >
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
        placeholder="Mínimo 12 caracteres"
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

.form-control:focus {
  border-color: var(--bs-primary);
  box-shadow: 0 0 0 0.25rem rgba(var(--bs-primary-rgb), 0.15);
}
</style>
