<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive, ref, watch } from 'vue';
import AvisoError from '@/components/alertas/AvisoError.vue';
import type { DatosNuevoUsuario, EmpleadoDisponible, RolDisponible } from './tipos';
import { cerrarModal } from './utilidadesModal';

const props = withDefaults(
  defineProps<{
    roles?: RolDisponible[];
    empleados?: EmpleadoDisponible[];
    guardando?: boolean;
    error?: string | null;
  }>(),
  {
    roles: () => [],
    empleados: () => [],
    guardando: false,
    error: null,
  },
);

const emit = defineEmits<{
  guardar: [datos: DatosNuevoUsuario];
}>();

const form = reactive({
  idEmpleado: null as number | null,
  nombreUsuario: '',
  email: '',
  password: '',
  idRol: null as number | null,
});
const textoEmpleadoBuscado = ref('');

// El <input> con <datalist> deja escribir y filtrar entre muchos empleados sin
// necesidad de un componente de búsqueda propio. Cuando el texto coincide
// exactamente con una opción de la lista (el usuario la escribió o la eligió
// del desplegable nativo), se resuelve el id_empleado correspondiente.
function textoDeEmpleado(empleado: EmpleadoDisponible) {
  return `${empleado.nombre} ${empleado.apellido} — #${empleado.id_empleado}`;
}

const empleadosDisponibles = computed(() => props.empleados);

watch(textoEmpleadoBuscado, (texto) => {
  const empleado = empleadosDisponibles.value.find((e) => textoDeEmpleado(e) === texto);
  form.idEmpleado = empleado ? empleado.id_empleado : null;
});

function limpiarFormulario() {
  form.idEmpleado = null;
  form.nombreUsuario = '';
  form.email = '';
  form.password = '';
  form.idRol = null;
  textoEmpleadoBuscado.value = '';
}

function guardar() {
  emit('guardar', {
    id_empleado: form.idEmpleado,
    nombre_usuario: form.nombreUsuario,
    email: form.email,
    password: form.password,
    id_rol: form.idRol,
  });
}

function cerrar() {
  cerrarModal('modalCrearUsuario');
}

// Limpia los campos cada vez que se abre el modal, para que no arrastre
// los datos del usuario creado en la apertura anterior.
let elementoModal: HTMLElement | null = null;
onMounted(() => {
  elementoModal = document.getElementById('modalCrearUsuario');
  elementoModal?.addEventListener('show.bs.modal', limpiarFormulario);
});
onUnmounted(() => {
  elementoModal?.removeEventListener('show.bs.modal', limpiarFormulario);
});

defineExpose({ cerrar });
</script>

<template>
  <div class="modal fade" id="modalCrearUsuario" tabindex="-1" aria-hidden="true">
    <div class="modal-dialog modal-dialog-centered">
      <div class="modal-content">
        <div class="modal-header encabezado-oscuro">
          <h2 class="fuente-marca fs-6 mb-0"><i class="bi bi-person-plus"></i> Crear Nuevo Usuario</h2>
          <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>
        </div>

        <div class="modal-body">
          <AvisoError :mensaje="error" />

          <div class="mb-3">
            <label class="etiqueta-campo form-label">Empleado <span class="text-danger">*</span></label>
            <input
              v-model="textoEmpleadoBuscado"
              list="listaEmpleadosDisponibles"
              type="text"
              class="form-control"
              placeholder="Escribe para buscar un empleado…"
              autocomplete="off"
            />
            <datalist id="listaEmpleadosDisponibles">
              <option
                v-for="empleado in empleadosDisponibles"
                :key="empleado.id_empleado"
                :value="textoDeEmpleado(empleado)"
              />
            </datalist>
          </div>

          <div class="mb-3">
            <label class="etiqueta-campo form-label">Usuario <span class="text-danger">*</span></label>
            <input v-model="form.nombreUsuario" type="text" class="form-control" placeholder="ej: jmartinez" />
          </div>

          <div class="mb-3">
            <label class="etiqueta-campo form-label">Correo electrónico <span class="text-danger">*</span></label>
            <input v-model="form.email" type="email" class="form-control" placeholder="usuario@correo.com" />
          </div>

          <div class="mb-3">
            <label class="etiqueta-campo form-label">Contraseña <span class="text-danger">*</span></label>
            <input v-model="form.password" type="password" class="form-control" placeholder="Mínimo 6 caracteres" />
          </div>

          <div class="mb-3">
            <label class="etiqueta-campo form-label">Rol <span class="text-danger">*</span></label>
            <select v-model="form.idRol" class="form-select">
              <option :value="null" disabled>Selecciona un rol…</option>
              <option v-for="rol in roles" :key="rol.id_rol" :value="rol.id_rol">
                {{ rol.nombre }}
              </option>
            </select>
          </div>
        </div>

        <div class="modal-footer">
          <button type="button" class="btn btn-outline-secondary" data-bs-dismiss="modal" :disabled="guardando">
            Cancelar
          </button>
          <button type="button" class="btn btn-primary" :disabled="guardando" @click="guardar">
            {{ guardando ? 'Guardando…' : 'Guardar Usuario' }}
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
