<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import api from '@/services/api';
import permisosService from '@/services/permisos.service';
import AvisoExito from '@/components/alertas/AvisoExito.vue';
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
import { abrirModal } from './utilidadesModal';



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
    const response = await api.get('/roles');
    rolesDisponibles.value = (response.data as RolDisponible[]).filter((rol) => rol.estado === 'activo');
  } catch (err) {
    // Los selectores de rol simplemente quedan vacíos; no bloquea el resto de la pantalla.
  }
}

async function cargarEmpleadosDisponibles() {
  try {
    const response = await api.get('/empleados');
    empleadosDisponibles.value = (response.data as EmpleadoDisponible[]).filter(
      (empleado) => empleado.estado === 'activo',
    );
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

function abrirEdicion(usuario: Usuario) {
  usuarioSeleccionado.value = usuario;
  abrirModal('modalEditarUsuario');
}

function abrirRestablecer(usuario: Usuario) {
  usuarioParaRestablecer.value = usuario;
  abrirModal('modalRestablecerContrasena');
}

function abrirPermisosEspeciales(usuario: Usuario) {
  usuarioParaPermisosEspeciales.value = usuario;
  abrirModal('modalPermisosEspecialesUsuario');
  cargarPermisosEspeciales(usuario.id_usuario);
}

async function cargarPermisosEspeciales(idUsuario: number) {
  cargandoPermisosEspeciales.value = true;
  errorPermisosEspeciales.value = null;

  try {
    const [resCatalogo, resEspeciales] = await Promise.all([
      api.get('/permisos'),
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
    });
    await cargarPermisosEspeciales(datos.id_usuario);
  } catch (err) {
    errorPermisosEspeciales.value = 'No se pudo asignar el permiso especial';
  } finally {
    guardandoPermisoEspecial.value = false;
  }
}

async function onDesactivarPermisoEspecial(datos: DatosDesactivarPermisoEspecial) {
  idDesactivandoPermisoEspecial.value = datos.id_permiso;
  errorPermisosEspeciales.value = null;

  try {
    await api.patch(`/usuarios/${datos.id_usuario}/permisos/${datos.id_permiso}/estado`);
    await cargarPermisosEspeciales(datos.id_usuario);
  } catch (err) {
    errorPermisosEspeciales.value = 'No se pudo desactivar el permiso especial';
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
  } catch (err) {
    errorCreacion.value = 'No se pudo guardar el usuario';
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
    if (datos.id_rol) {
      await api.patch(`/usuarios/${datos.id_usuario}/rol`, {
        id_rol: datos.id_rol,
      });
    }
    refEditarUsuario.value?.cerrar();
    await cargarUsuarios();
    refAvisoExito.value?.mostrar('Nombre de usuario actualizado correctamente');
  } catch (err) {
    errorEdicion.value = 'No se pudo actualizar el usuario';
  } finally {
    guardandoEdicion.value = false;
  }
}

async function alternarEstadoUsuario(usuario: Usuario) {
  idCambiandoEstado.value = usuario.id_usuario;
  error.value = '';

  try {
    const activo = usuario.estado !== 'activo';
    await api.patch(`/usuarios/${usuario.id_usuario}/estado`, { activo });
    await cargarUsuarios();
  } catch (err) {
    error.value = 'No se pudo cambiar el estado del usuario';
  } finally {
    idCambiandoEstado.value = null;
  }
}

async function onRestablecerContrasena(datos: DatosRestablecerContrasena) {
  errorRestablecer.value = null;
  guardandoRestablecer.value = true;

  try {
    await api.put(`/usuarios/${datos.id_usuario}/password`, {
      password: datos.password,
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
          <div class="input-group" style="max-width: 280px">
            <span class="input-group-text bg-white"><i class="bi bi-search"></i></span>
            <input
              v-model="busqueda"
              type="text"
              class="form-control"
              placeholder="Buscar por usuario, nombre o correo…"
            />
          </div>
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
          @click="abrirModal('modalCrearUsuario')"
        >
          <i class="bi bi-plus-lg me-1"></i>Nuevo Usuario
        </button>
      </div>

      <div v-if="error" class="alert alert-danger d-flex align-items-center gap-2 py-2" role="alert">
        <i class="bi bi-exclamation-circle-fill" aria-hidden="true"></i>
        <span>{{ error }}</span>
      </div>

      <div v-if="!permisosService.puede('usuarios', 'ver')" class="alert alert-secondary">
        No tienes permiso para ver el listado de usuarios.
      </div>

      <template v-else>
      <div class="row row-cols-2 row-cols-md-4 g-3 mb-4">
        <div class="col" v-for="tarjeta in tarjetasEstadisticas" :key="tarjeta.etiqueta">
          <div class="card shadow-sm h-100">
            <div class="card-body d-flex align-items-center gap-3">
              <div
                class="icono-estadistica d-flex align-items-center justify-content-center flex-shrink-0 rounded-3"
                :class="tarjeta.clase"
              >
                <i class="bi" :class="tarjeta.icono"></i>
              </div>
              <div>
                <div class="numero-estadistica">{{ tarjeta.valor }}</div>
                <div class="small text-secondary">{{ tarjeta.etiqueta }}</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="card shadow-sm overflow-hidden">
        <div class="table-responsive">
          <table class="table table-hover align-middle mb-0">
            <thead>
              <tr>
                <th>Usuario</th>
                <th>Nombre completo</th>
                <th>Correo electrónico</th>
                <th>Rol</th>
                <th>Estado</th>
                <th class="text-center">Acciones</th>
              </tr>
            </thead>
            <tbody v-if="cargando">
              <tr>
                <td colspan="6" class="text-center text-secondary py-4">Cargando usuarios…</td>
              </tr>
            </tbody>
            <tbody v-else-if="usuariosFiltrados.length === 0">
              <tr>
                <td colspan="6" class="text-center text-secondary py-4">No se encontraron usuarios.</td>
              </tr>
            </tbody>
            <tbody v-else>
              <tr v-for="usuario in usuariosFiltrados" :key="usuario.id_usuario">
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
                      @click="alternarEstadoUsuario(usuario)"
                    >
                      <i class="bi" :class="usuario.estado === 'activo' ? 'bi-slash-circle' : 'bi-check-circle'"></i>
                    </button>
                    <button
                      v-if="permisosService.puede('usuarios', 'cambiar contraseña')"
                      type="button"
                      class="btn btn-sm btn-outline-secondary"
                      title="Restablecer contraseña"
                      @click="abrirRestablecer(usuario)"
                    >
                      <i class="bi bi-key"></i>
                    </button>
                    <button
                      v-if="permisosService.puede('usuarios', 'gestionar permisos')"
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
            </tbody>
          </table>
        </div>
        <div class="card-footer d-flex justify-content-between align-items-center">
          <span class="small text-secondary">
            {{ usuariosFiltrados.length }} de {{ usuarios.length }} usuarios · Activos:
            {{ totalActivos }} · Inactivos: {{ totalInactivos }}
          </span>
          <nav aria-label="Paginación de usuarios">
            <ul class="pagination pagination-sm mb-0">
              <li class="page-item"><a class="page-link" href="#">‹</a></li>
              <li class="page-item active"><a class="page-link" href="#">1</a></li>
              <li class="page-item"><a class="page-link" href="#">›</a></li>
            </ul>
          </nav>
        </div>
      </div>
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
/* Remapea los tokens de color de Bootstrap a la paleta institucional:
   badges, alertas y botones los heredan automáticamente (también dentro
   de los modales hijos, montados como descendientes de .pagina-usuarios). */
.pagina-usuarios {
  --bs-primary: #254e94;
  --bs-primary-rgb: 37, 78, 148;
  --bs-primary-text-emphasis: #254e94;
  --bs-primary-bg-subtle: #eff6ff;
  --bs-primary-border-subtle: rgba(37, 78, 148, 0.15);

  --bs-dark: #1b3a6b;
  --bs-dark-rgb: 27, 58, 107;

  --bs-warning: #c8991a;
  --bs-warning-rgb: 200, 153, 26;
  --bs-warning-text-emphasis: #78350f;
  --bs-warning-bg-subtle: #fffbeb;
  --bs-warning-border-subtle: rgba(200, 153, 26, 0.3);

  --bs-success: #16a34a;
  --bs-success-rgb: 22, 163, 74;
  --bs-success-text-emphasis: #15803d;
  --bs-success-bg-subtle: #dcfce7;

  --bs-danger: #dc2626;
  --bs-danger-rgb: 220, 38, 38;
  --bs-danger-text-emphasis: #991b1b;
  --bs-danger-bg-subtle: #fee2e2;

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

.icono-estadistica {
  width: 40px;
  height: 40px;
  font-size: 1.05rem;
}
.icono-estadistica.icono-morado {
  background: rgba(124, 58, 237, 0.1);
  color: var(--morado);
}

.numero-estadistica {
  font-size: 1.3rem;
  font-weight: 700;
  color: var(--bs-dark);
  line-height: 1;
}

.codigo-usuario {
  font-family: monospace;
  color: var(--bs-primary);
  font-weight: 600;
}
</style>
