<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import api from '@/services/api';
import permisosService from '@/services/permisos.service';
import AvisoExito from '@/components/alertas/AvisoExito.vue';
import AvisoError from '@/components/alertas/AvisoError.vue';
import TarjetasEstadisticas from '@/components/tarjetas/TarjetasEstadisticas.vue';
import TablaListado from '@/components/tablas/TablaListado.vue';
import CampoBusquedaTabla from '@/components/tablas/CampoBusquedaTabla.vue';
import ModalAnularConMotivo from '@/components/modales/ModalAnularConMotivo.vue';
import CrearUsuario from './CrearUsuario.vue';
import EditarUsuario from './EditarUsuario.vue';
import RestablecerContraseñaUsuarios from './RestablecerContraseñaUsuarios.vue';
import PermisosEspecialesUsuario from './PermisosEspecialesUsuario.vue';
import type {
  DatosAsignarPermisoEspecial,
  DatosDesactivarPermisoEspecial,
  DatosEdicionUsuario,
  DatosNuevoUsuario,
  DatosRestablecerContrasena,
  EmpleadoDisponible,
  Permiso,
  PermisoEspecialUsuario,
  RolDisponible,
  Usuario,
} from './tipos';
import { abrirModal } from '@/utils/modal';



const usuarios = ref<Usuario[]>([]);
const cargando = ref(false);
const error = ref('');
const rolesDisponibles = ref<RolDisponible[]>([]);
const empleadosDisponibles = ref<EmpleadoDisponible[]>([]);

async function cargarUsuarios() {
  cargando.value = true;
  error.value = '';

  try {
    const response = await api.get('/usuarios');
    usuarios.value = response.data;
  } catch (err) {
    error.value = 'No se pudieron cargar los usuarios';
  } finally {
    cargando.value = false;
  }
}

async function cargarRolesDisponibles() {
  try {
    const response = await api.get('/roles/selector');
    rolesDisponibles.value = response.data as RolDisponible[];
  } catch (err) {
    // Los selectores de rol simplemente quedan vacíos; no bloquea el resto de la pantalla.
  }
}

// /empleados/selector ya devuelve solo empleados activos.
async function cargarEmpleadosDisponibles() {
  try {
    const response = await api.get('/empleados/selector');
    empleadosDisponibles.value = response.data as EmpleadoDisponible[];
  } catch (err) {
    // El buscador de empleado simplemente queda vacío; no bloquea el resto de la pantalla.
  }
}

onMounted(() => {
  if (permisosService.puede('usuarios', 'ver')) {
    cargarUsuarios();
  }
  cargarRolesDisponibles();
  cargarEmpleadosDisponibles();
});

const busqueda = ref('');
const filtroEstado = ref('');
const usuarioSeleccionado = ref<Usuario | null>(null);
const refCrearUsuario = ref<InstanceType<typeof CrearUsuario> | null>(null);
const refEditarUsuario = ref<InstanceType<typeof EditarUsuario> | null>(null);
const guardandoCreacion = ref(false);
const errorCreacion = ref<string | null>(null);
const guardandoEdicion = ref(false);
const errorEdicion = ref<string | null>(null);
const idCambiandoEstado = ref<number | null>(null);
const usuarioParaDesactivar = ref<Usuario | null>(null);
const refConfirmarDesactivacion = ref<InstanceType<typeof ModalAnularConMotivo> | null>(null);
const confirmandoDesactivacion = ref(false);
const errorDesactivacion = ref<string | null>(null);
const usuarioParaRestablecer = ref<Usuario | null>(null);
const refRestablecerContrasena = ref<InstanceType<typeof RestablecerContraseñaUsuarios> | null>(null);
const guardandoRestablecer = ref(false);
const errorRestablecer = ref<string | null>(null);
const usuarioParaPermisosEspeciales = ref<Usuario | null>(null);
const refPermisosEspeciales = ref<InstanceType<typeof PermisosEspecialesUsuario> | null>(null);
const catalogoPermisos = ref<Permiso[]>([]);
const permisosEspecialesUsuario = ref<PermisoEspecialUsuario[]>([]);
const cargandoPermisosEspeciales = ref(false);
const guardandoPermisoEspecial = ref(false);
const idDesactivandoPermisoEspecial = ref<number | null>(null);
const errorPermisosEspeciales = ref<string | null>(null);

const refAvisoExito = ref<InstanceType<typeof AvisoExito> | null>(null);

const usuariosFiltrados = computed(() =>
  usuarios.value.filter((u) => {
    const texto = `${u.nombre_usuario} ${u.nombre} ${u.apellido} ${u.email}`.toLowerCase();
    const coincideTexto = texto.includes(busqueda.value.toLowerCase());
    const coincideEstado = !filtroEstado.value || u.estado === filtroEstado.value;
    return coincideTexto && coincideEstado;
  }),
);

const totalActivos = computed(() => usuarios.value.filter((u) => u.estado === 'activo').length);
const totalInactivos = computed(
  () => usuarios.value.filter((u) => u.estado === 'inactivo').length,
);
const rolesEnUso = computed(
  () => new Set(usuarios.value.map((u) => u.rol).filter((rol): rol is string => Boolean(rol))).size,
);

const tarjetasEstadisticas = computed(() => [
  { etiqueta: 'Usuarios Activos', valor: totalActivos.value, icono: 'bi-check-circle', clase: 'bg-success-subtle text-success' },
  { etiqueta: 'Usuarios Inactivos', valor: totalInactivos.value, icono: 'bi-slash-circle', clase: 'bg-danger-subtle text-danger' },
  { etiqueta: 'Roles en Uso', valor: rolesEnUso.value, icono: 'bi-tags', clase: 'icono-morado' },
  { etiqueta: 'Total de Usuarios', valor: usuarios.value.length, icono: 'bi-people', clase: 'bg-warning-subtle text-warning-emphasis' },
]);

function abrirCreacion() {
  errorCreacion.value = null;
  abrirModal('modalCrearUsuario');
}

function abrirEdicion(usuario: Usuario) {
  errorEdicion.value = null;
  usuarioSeleccionado.value = usuario;
  abrirModal('modalEditarUsuario');
}

function abrirRestablecer(usuario: Usuario) {
  errorRestablecer.value = null;
  usuarioParaRestablecer.value = usuario;
  abrirModal('modalRestablecerContrasena');
}

function abrirPermisosEspeciales(usuario: Usuario) {
  errorPermisosEspeciales.value = null;
  usuarioParaPermisosEspeciales.value = usuario;
  abrirModal('modalPermisosEspecialesUsuario');
  cargarPermisosEspeciales(usuario.id_usuario);
}

async function cargarPermisosEspeciales(idUsuario: number) {
  cargandoPermisosEspeciales.value = true;
  errorPermisosEspeciales.value = null;

  try {
    const [resCatalogo, resEspeciales] = await Promise.all([
      api.get('/permisos/selector'),
      api.get(`/usuarios/${idUsuario}/permisos`),
    ]);
    catalogoPermisos.value = resCatalogo.data;
    permisosEspecialesUsuario.value = resEspeciales.data;
  } catch (err) {
    errorPermisosEspeciales.value = 'No se pudieron cargar los permisos especiales del usuario';
  } finally {
    cargandoPermisosEspeciales.value = false;
  }
}

async function onAsignarPermisoEspecial(datos: DatosAsignarPermisoEspecial) {
  errorPermisosEspeciales.value = null;
  guardandoPermisoEspecial.value = true;

  try {
    await api.put(`/usuarios/${datos.id_usuario}/permisos/${datos.id_permiso}`, {
      permitido: datos.permitido,
      motivo: datos.motivo,
    });
    await cargarPermisosEspeciales(datos.id_usuario);
  } catch (err: any) {
    errorPermisosEspeciales.value = err.response?.data?.message ?? 'No se pudo asignar el permiso especial';
  } finally {
    guardandoPermisoEspecial.value = false;
  }
}

async function onDesactivarPermisoEspecial(datos: DatosDesactivarPermisoEspecial) {
  idDesactivandoPermisoEspecial.value = datos.id_permiso;
  errorPermisosEspeciales.value = null;

  try {
    await api.patch(`/usuarios/${datos.id_usuario}/permisos/${datos.id_permiso}/estado`, {
      motivo: datos.motivo,
    });
    await cargarPermisosEspeciales(datos.id_usuario);
  } catch (err: any) {
    errorPermisosEspeciales.value = err.response?.data?.message ?? 'No se pudo desactivar el permiso especial';
  } finally {
    idDesactivandoPermisoEspecial.value = null;
  }
}

async function onGuardarUsuario(datos: DatosNuevoUsuario) {
  errorCreacion.value = null;
  guardandoCreacion.value = true;

  try {
    await api.post('/usuarios', {
      nombre_usuario: datos.nombre_usuario,
      password_hash: datos.password,
      id_empleado: datos.id_empleado,
      email: datos.email,
      id_rol: datos.id_rol,
    });
    refCrearUsuario.value?.cerrar();
    await cargarUsuarios();
    refAvisoExito.value?.mostrar('Usuario creado correctamente');
  } catch (err: any) {
    errorCreacion.value = err.response?.data?.message ?? 'No se pudo guardar el usuario';
  } finally {
    guardandoCreacion.value = false;
  }
}

async function onEditarUsuario(datos: DatosEdicionUsuario) {
  errorEdicion.value = null;
  guardandoEdicion.value = true;

  try {
    await api.patch(`/usuarios/${datos.id_usuario}/nombre`, {
      nombre: datos.nombre_usuario,
    });
    await api.patch(`/usuarios/${datos.id_usuario}/email`, {
      email: datos.email,
    });
    if (datos.id_rol) {
      await api.patch(`/usuarios/${datos.id_usuario}/rol`, {
        id_rol: datos.id_rol,
        motivo: datos.motivo_cambio_rol,
      });
    }
    refEditarUsuario.value?.cerrar();
    await cargarUsuarios();
    refAvisoExito.value?.mostrar('Usuario actualizado correctamente');
  } catch (err: any) {
    errorEdicion.value = err.response?.data?.message ?? 'No se pudo actualizar el usuario';
  } finally {
    guardandoEdicion.value = false;
  }
}

async function activarUsuario(usuario: Usuario) {
  idCambiandoEstado.value = usuario.id_usuario;
  error.value = '';

  try {
    await api.patch(`/usuarios/${usuario.id_usuario}/estado`, { activo: true });
    await cargarUsuarios();
  } catch (err: any) {
    error.value = err.response?.data?.message ?? 'No se pudo cambiar el estado del usuario';
  } finally {
    idCambiandoEstado.value = null;
  }
}

// Reactivar un usuario no pide confirmación ni motivo (acción de bajo riesgo); desactivarlo
// sí, porque le corta el acceso al sistema.
function solicitarCambioEstado(usuario: Usuario) {
  if (usuario.estado === 'activo') {
    errorDesactivacion.value = null;
    usuarioParaDesactivar.value = usuario;
    abrirModal('modalConfirmarDesactivacion');
    return;
  }
  activarUsuario(usuario);
}

// El backend exige el motivo y lo guarda en la bitácora junto con el usuario y la fecha.
async function confirmarDesactivacion(datos: { motivo: string }) {
  if (!usuarioParaDesactivar.value) {
    return;
  }
  confirmandoDesactivacion.value = true;
  errorDesactivacion.value = null;
  try {
    await api.patch(`/usuarios/${usuarioParaDesactivar.value.id_usuario}/estado`, {
      activo: false,
      motivo: datos.motivo,
    });
    await cargarUsuarios();
    refConfirmarDesactivacion.value?.cerrar();
  } catch (err: any) {
    errorDesactivacion.value = err.response?.data?.message ?? 'No se pudo desactivar el usuario';
  } finally {
    confirmandoDesactivacion.value = false;
  }
}

async function onRestablecerContrasena(datos: DatosRestablecerContrasena) {
  errorRestablecer.value = null;
  guardandoRestablecer.value = true;

  try {
    await api.put(`/usuarios/${datos.id_usuario}/password`, {
      password: datos.password,
      motivo: datos.motivo,
    });
    refRestablecerContrasena.value?.cerrar();
    refAvisoExito.value?.mostrar('Contraseña actualizada correctamente');
  } catch (err: any) {
    errorRestablecer.value = err.response?.data?.message ?? 'No se pudo restablecer la contraseña';
  } finally {
    guardandoRestablecer.value = false;
  }
}
</script>

<template>
  <div class="pagina-usuarios min-vh-100 bg-light">
    <AvisoExito ref="refAvisoExito" />

    <div class="container-fluid p-4">
      <div class="mb-4">
        <h1 class="fuente-marca fs-4 text-dark mb-1">Gestión de Usuarios del Sistema</h1>
        <p class="text-secondary mb-0">
          Crear, modificar, desactivar, restablecer contraseñas y asignar roles según permisos.
        </p>
      </div>

      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div v-if="permisosService.puede('usuarios', 'ver')" class="d-flex flex-wrap gap-2">
          <CampoBusquedaTabla v-model="busqueda" placeholder="Buscar por usuario, nombre o correo…" />
          <select v-model="filtroEstado" class="form-select" style="max-width: 180px">
            <option value="">Todos los estados</option>
            <option value="activo">Activos</option>
            <option value="inactivo">Inactivos</option>
          </select>
        </div>
        <button
          v-if="permisosService.puede('usuarios', 'crear')"
          type="button"
          class="btn btn-primary"
          @click="abrirCreacion"
        >
          <i class="bi bi-plus-lg me-1"></i>Nuevo Usuario
        </button>
      </div>

      <AvisoError :mensaje="error" variante="pagina" />

      <div v-if="!permisosService.puede('usuarios', 'ver')" class="alert alert-secondary">
        No tienes permiso para ver el listado de usuarios.
      </div>

      <template v-else>
      <TarjetasEstadisticas :tarjetas="tarjetasEstadisticas" :columnas-md="4" />

      <TablaListado
        :items="usuariosFiltrados"
        :cargando="cargando"
        :cantidad-columnas="6"
        nombre-entidad-plural="usuarios"
        :total-sin-filtrar="usuarios.length"
        :total-activos="totalActivos"
        :total-inactivos="totalInactivos"
      >
        <template #encabezado>
          <tr>
            <th>Usuario</th>
            <th>Nombre completo</th>
            <th>Correo electrónico</th>
            <th>Rol</th>
            <th>Estado</th>
            <th class="text-center">Acciones</th>
          </tr>
        </template>
        <template #fila="{ item: usuario }">
          <tr>
            <td><span class="codigo-usuario">{{ usuario.nombre_usuario }}</span></td>
            <td class="fw-semibold text-dark">{{ usuario.nombre }} {{ usuario.apellido }}</td>
            <td>{{ usuario.email }}</td>
            <td>
              <span class="badge rounded-pill bg-primary-subtle text-primary-emphasis border border-primary-subtle">
                {{ usuario.rol }}
              </span>
            </td>
            <td>
              <span
                class="badge rounded-pill"
                :class="usuario.estado === 'activo' ? 'bg-success-subtle text-success' : 'bg-danger-subtle text-danger'"
              >
                {{ usuario.estado === 'activo' ? 'ACTIVO' : 'INACTIVO' }}
              </span>
            </td>
            <td class="text-center">
              <div class="btn-group" role="group">
                <button
                  v-if="permisosService.puede('usuarios', 'editar')"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  title="Editar"
                  @click="abrirEdicion(usuario)"
                >
                  <i class="bi bi-pencil"></i>
                </button>
                <button
                  v-if="permisosService.puede('usuarios', usuario.estado === 'activo' ? 'desactivar' : 'activar')"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  :title="usuario.estado === 'activo' ? 'Desactivar' : 'Activar'"
                  :disabled="idCambiandoEstado === usuario.id_usuario"
                  @click="solicitarCambioEstado(usuario)"
                >
                  <i class="bi" :class="usuario.estado === 'activo' ? 'bi-slash-circle' : 'bi-check-circle'"></i>
                </button>
                <button
                  v-if="permisosService.puede('usuarios', 'cambiar-contraseña')"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  title="Restablecer contraseña"
                  @click="abrirRestablecer(usuario)"
                >
                  <i class="bi bi-key"></i>
                </button>
                <button
                  v-if="permisosService.puede('usuarios', 'gestionar-permisos')"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  title="Permisos especiales"
                  @click="abrirPermisosEspeciales(usuario)"
                >
                  <i class="bi bi-shield-lock"></i>
                </button>
              </div>
            </td>
          </tr>
        </template>
      </TablaListado>
      </template>
    </div>

    <CrearUsuario
      ref="refCrearUsuario"
      :roles="rolesDisponibles"
      :empleados="empleadosDisponibles"
      :guardando="guardandoCreacion"
      :error="errorCreacion"
      @guardar="onGuardarUsuario"
    />

    <EditarUsuario
      ref="refEditarUsuario"
      :usuario="usuarioSeleccionado"
      :roles="rolesDisponibles"
      :guardando="guardandoEdicion"
      :error="errorEdicion"
      @guardar="onEditarUsuario"
    />

    <ModalAnularConMotivo
      id="modalConfirmarDesactivacion"
      ref="refConfirmarDesactivacion"
      icono="bi-slash-circle"
      titulo="Desactivar Usuario"
      texto-anular="Desactivar"
      texto-procesando="Desactivando…"
      etiqueta-motivo="Motivo de la desactivación"
      placeholder-motivo="Ej. el empleado ya no trabaja en el colegio"
      ayuda-motivo="Queda registro de este motivo y de quién desactivó al usuario."
      :guardando="confirmandoDesactivacion"
      :error="errorDesactivacion"
      @confirmar="confirmarDesactivacion"
    >
      <p v-if="usuarioParaDesactivar" class="mb-0">
        ¿Deseas desactivar al usuario <strong>{{ usuarioParaDesactivar.nombre_usuario }}</strong
        >? Se le cortará el acceso al sistema. Podrás reactivarlo más adelante.
      </p>
    </ModalAnularConMotivo>

    <RestablecerContraseñaUsuarios
      ref="refRestablecerContrasena"
      :usuario="usuarioParaRestablecer"
      :guardando="guardandoRestablecer"
      :error="errorRestablecer"
      @guardar="onRestablecerContrasena"
    />

    <PermisosEspecialesUsuario
      ref="refPermisosEspeciales"
      :usuario="usuarioParaPermisosEspeciales"
      :catalogo="catalogoPermisos"
      :especiales="permisosEspecialesUsuario"
      :cargando="cargandoPermisosEspeciales"
      :guardando="guardandoPermisoEspecial"
      :id-desactivando="idDesactivandoPermisoEspecial"
      :error="errorPermisosEspeciales"
      @asignar="onAsignarPermisoEspecial"
      @desactivar="onDesactivarPermisoEspecial"
    />
  </div>
</template>

<style scoped>
/* La paleta institucional (--bs-primary/--bs-dark/etc.) ya no se redeclara
   aquí: vive una sola vez en src/assets/tema.css (:root) y se hereda.
   --morado sí es específico de esta pantalla (icono de "Roles en Uso"). */
.pagina-usuarios {
  --morado: #7c3aed;

  font-family: 'Source Sans 3', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  color: #1f2937;
}

.fuente-marca {
  font-family: Merriweather, Georgia, serif;
}

.pagina-usuarios .btn-primary {
  --bs-btn-bg: var(--bs-primary);
  --bs-btn-border-color: var(--bs-primary);
  --bs-btn-hover-bg: var(--bs-dark);
  --bs-btn-hover-border-color: var(--bs-dark);
}

.pagina-usuarios .btn-outline-secondary {
  --bs-btn-color: var(--bs-dark);
  --bs-btn-hover-bg: var(--bs-dark);
  --bs-btn-hover-border-color: var(--bs-dark);
}

.pagina-usuarios .form-control:focus,
.pagina-usuarios .form-select:focus {
  border-color: var(--bs-primary);
  box-shadow: 0 0 0 0.25rem rgba(var(--bs-primary-rgb), 0.15);
}

.pagina-usuarios thead th {
  background: var(--bs-dark);
  color: #fff;
  font-size: 0.74rem;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  border: none;
}

/* "Roles en Uso" es la única tarjeta con un color fuera de la paleta institucional
   (morado). TarjetasEstadisticas.vue solo sabe pintar la clase que le pasan, así
   que la regla vive aquí y usa :deep() para alcanzar el ícono dentro del
   componente hijo (:deep() es la forma estándar en Vue de que un <style scoped>
   del padre afecte al DOM interno de un componente que renderiza). */
:deep(.icono-morado) {
  background: rgba(124, 58, 237, 0.1);
  color: var(--morado);
}

.codigo-usuario {
  font-family: monospace;
  color: var(--bs-primary);
  font-weight: 600;
}
</style>
