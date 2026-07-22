<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive, ref, watch } from 'vue';
import ModalBase from '@/components/modales/ModalBase.vue';
import type { DatosNuevoUsuario, EmpleadoDisponible, RolDisponible } from './tipos';
import { cerrarModal } from '@/utils/modal';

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
  <ModalBase
    id="modalCrearUsuario"
    icono="bi-person-plus"
    titulo="Crear Nuevo Usuario"
    texto-guardar="Guardar Usuario"
    :error="error"
    :guardando="guardando"
    @guardar="guardar"
  >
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
