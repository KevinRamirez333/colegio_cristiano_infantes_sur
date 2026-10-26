<script setup lang="ts">
import logoColegio from '@/assets/logo_colegio.jpeg';
import { computed, onMounted, ref, watch } from 'vue';
import { RouterView, useRoute, useRouter } from 'vue-router';
import api from '@/services/api';
import sesionService from '@/services/sesion.service';
import permisosService from '@/services/permisos.service';
import AvisoExito from '@/components/alertas/AvisoExito.vue';
import CambiarContraseñaUsuario from '../gestionUsuarios/CambiarContraseñaUsuario.vue';
import type { DatosCambiarPassword } from '../gestionUsuarios/tipos';
import type { CicloEscolar } from '../gestionCicloEscolar/tipos';
import { abrirModal } from '@/utils/modal';
import { cicloActivoCambio } from '@/utils/cicloActivoActualizado';

const router = useRouter();
const route = useRoute();

// Datos del usuario autenticado: se decodifican una sola vez del token (no cambian
// durante la sesión, hasta el próximo login).
const datosSesion = sesionService.obtenerDatosSesion();

// nombre_usuario es el que se usa para iniciar sesión (ej. "k_ramirez"), no el nombre
// real de la persona. Para mostrar algo legible en el menú se arma a partir del
// nombre/apellido del empleado (solo la primera palabra de cada uno, por si llevan
// nombre/apellido compuesto): "Kevin Daniel" + "Ramirez Marín" -> "Kevin Ramirez". Si
// por lo que sea el token no trae esos datos, cae de vuelta al nombre de usuario.
const nombreMostrar = computed(() => {
  const nombre = datosSesion?.nombre_empleado?.trim().split(/\s+/)[0];
  const apellido = datosSesion?.apellido_empleado?.trim().split(/\s+/)[0];
  if (nombre && apellido) {
    return `${nombre} ${apellido}`;
  }
  return datosSesion?.usuario ?? 'Usuario';
});

const inicialesUsuario = computed(() => {
  const nombre = datosSesion?.nombre_empleado?.trim()[0];
  const apellido = datosSesion?.apellido_empleado?.trim()[0];
  if (nombre && apellido) {
    return `${nombre}${apellido}`.toUpperCase();
  }
  return (datosSesion?.usuario ?? '??').slice(0, 2).toUpperCase();
});

const menuAbierto = ref(true);

// Solo para mostrarlo en la barra superior: se consulta una sola vez al entrar al
// sistema (este componente es el layout de todo lo autenticado, RouterView cambia
// adentro sin volver a montarlo, así que no se repite la consulta al navegar entre
// módulos). A propósito NO se guarda en un servicio compartido para que otros módulos
// lo lean de ahí: cada uno que de verdad necesite el ciclo activo para su propia
// lógica (crear algo, filtrar algo) debe seguir consultándolo fresco, para no arrastrar
// un ciclo desactualizado si alguien activa uno distinto durante la sesión.
const cicloActivo = ref<CicloEscolar | null>(null);

async function cargarCicloActivo() {
  try {
    const response = await api.get('/ciclo-escolar');
    cicloActivo.value = (response.data as CicloEscolar[]).find((c) => c.estado === 'activo') ?? null;
  } catch {
    cicloActivo.value = null;
  }
}

onMounted(() => {
  cargarCicloActivo();
});

// Se refresca también cuando Gestión de Ciclo Escolar reabre/cierra un ciclo (ver
// utils/cicloActivoActualizado.ts), sin tener que recargar la página ni volver a
// iniciar sesión.
watch(cicloActivoCambio, () => {
  cargarCicloActivo();
});

const refAvisoExito = ref<InstanceType<typeof AvisoExito> | null>(null);
const refCambiarContrasena = ref<InstanceType<typeof CambiarContraseñaUsuario> | null>(null);
const guardandoContrasena = ref(false);
const errorContrasena = ref<string | null>(null);

function abrirCambiarContrasena() {
  errorContrasena.value = null;
  abrirModal('modalCambiarContrasenaUsuario');
}

async function onCambiarContrasena(datos: DatosCambiarPassword) {
  errorContrasena.value = null;
  guardandoContrasena.value = true;

  try {
    // Sin id en la ruta: el backend identifica al usuario por el token, no hace
    // falta (ni se debe poder) decirle sobre cuál cuenta operar.
    await api.patch('/usuarios/password', {
      PasswordActual: datos.passwordActual,
      nuevaPassword: datos.passwordNueva,
    });
    refCambiarContrasena.value?.cerrar();
    refAvisoExito.value?.mostrar('Contraseña actualizada correctamente');
  } catch (err: any) {
    errorContrasena.value = err.response?.data?.message ?? 'No se pudo actualizar la contraseña';
  } finally {
    guardandoContrasena.value = false;
  }
}

// Relaciona cada clave del menú con el nombre de ruta que le corresponde.
// Los enlaces sin ruta todavía no navegan, solo quedan pendientes de implementar.
const rutaPorClave: Record<string, string> = {
  dashboard: 'dashboard',
  usuarios: 'gestion-usuarios',
  roles: 'gestion-roles',
  permisos: 'gestion-permisos',
  bitacora: 'bitacora',
  cargos: 'gestion-cargos',
  'tipos-empleado': 'gestion-tipos-empleado',
  empleados: 'gestion-empleados',
  catedraticos: 'gestion-catedraticos',
  materias: 'gestion-materias',
  'niveles-educativos': 'gestion-niveles-educativos',
  grados: 'gestion-grados',
  secciones: 'gestion-secciones',
  'secciones-de-grados': 'asignacion-secciones',
  horarios: 'gestion-horarios',
  inscripciones: 'gestion-inscripciones',
  calificaciones: 'gestion-calificaciones',
  actividades: 'gestion-actividades',
  editoriales: 'gestion-editoriales',
  libros: 'gestion-libros',
  uniformes: 'gestion-uniformes',
  tallas: 'gestion-tallas',
  'existencias-uniformes': 'gestion-existencias-uniformes',
  'pago-uniformes': 'gestion-pago-uniformes',
  'pago-actividades': 'gestion-pago-actividades',
  'pagos-inscripcion': 'gestion-pago-inscripciones',
  'precios-inscripcion': 'gestion-precios-inscripcion',
  'pago-libros': 'gestion-pago-libros',
  'pago-mensualidades': 'gestion-pago-mensualidad',
  'control-mensualidades': 'gestion-control-mensualidades',
  'tipos-egreso': 'gestion-tipos-egreso',
  'control-egresos': 'gestion-egresos',
  paquetes: 'gestion-paquetes',
  'ciclo-escolar': 'gestion-ciclo-escolar',
  salarios: 'gestion-salarios',
  adelantos: 'gestion-adelantos',
  alumnos: 'gestion-alumnos',
  'padres-encargados': 'gestion-encargados',
  suspensiones: 'gestion-suspensiones',
  'tipos-documento': 'gestion-tipos-documento',
  'recepcion-documentos': 'gestion-recepcion-documentos',
  'entrega-documentos': 'gestion-entrega-documentos',
  'recepcion-estudiantes': 'gestion-recepcion',
  'reportes-financieros': 'gestion-reportes-financieros',
  'reportes-academicos': 'gestion-reportes-academicos',
  'reportes-administrativos': 'gestion-reportes-administrativos',
};

// El permiso de un enlace normalmente coincide con su clave, salvo cuando el
// módulo de permisos usa un nombre con espacios (ver bd_colegio.sql / permisos.service.ts).
// Solo hace falta listar aquí las claves que difieren de su permisoModulo.
const permisoModuloPorClave: Record<string, string> = {
  dashboard: 'Dashboard',
  'tipos-empleado': 'tipos-de-empleado',
  'niveles-educativos': 'nivel-educativo',
  'ciclo-escolar': 'ciclo-escolar',
  'pago-uniformes': 'pago-uniformes',
  'pago-actividades': 'pago-actividades',
  'pagos-inscripcion': 'pago-inscripciones',
  'precios-inscripcion': 'precios-inscripcion',
  'pago-mensualidades': 'pago-mensualidades',
  'control-mensualidades': 'control-mensualidades',
  'control-egresos': 'Egresos',
  'padres-encargados': 'encargados',
  'tipos-documento': 'tipos-de-documento',
  'recepcion-documentos': 'recepcion-de-documentos',
  'recepcion-estudiantes': 'recepcion',
  'secciones-de-grados': 'Asignacion-Secciones',
};

// El enlace activo se calcula a partir de la ruta actual (meta.clave),
// así se mantiene correcto aunque se recargue la página o se navegue por URL directa.
const enlaceActivo = computed(() => (route.meta.clave as string) ?? '');

// Solo se filtran por permiso los enlaces que ya tienen una ruta real conectada
// (rutaPorClave); los demás son secciones aún no implementadas y siguen visibles
// como vista previa de los módulos planeados.
function puedeVerEnlace(clave: string): boolean {
  return !rutaPorClave[clave] || permisosService.puedeModulo(permisoModuloPorClave[clave] ?? clave);
}

const seccionesMenuVisibles = computed(() =>
  seccionesMenu
    .map((seccion) => ({
      ...seccion,
      enlaces: seccion.enlaces
        .map((enlace) =>
          enlace.subenlaces
            ? { ...enlace, subenlaces: enlace.subenlaces.filter((sub) => puedeVerEnlace(sub.clave)) }
            : enlace,
        )
        .filter((enlace) => (enlace.subenlaces ? enlace.subenlaces.length > 0 : puedeVerEnlace(enlace.clave))),
    }))
    .filter((seccion) => seccion.enlaces.length > 0),
);

// Un grupo con sub-enlaces (p. ej. "Gestión de Empleados") se muestra ya desplegado
// si la ruta activa es una de sus hijas, para que al recargar la página en Cargos
// o Empleados no quede el submenú colapsado sin ninguna pista visual de dónde está.
function grupoAbierto(enlace: EnlaceMenu): boolean {
  return enlace.subenlaces?.some((sub) => sub.clave === enlaceActivo.value) ?? false;
}

const seleccionarEnlace = (clave: string) => {
  const nombreRuta = rutaPorClave[clave];
  if (nombreRuta) {
    router.push({ name: nombreRuta });
  }
};

const logout = () => {
  sessionStorage.removeItem('token'); // elimina el token
  permisosService.limpiar();

  router.push('/');
};

interface SubenlaceMenu {
  clave: string;
  texto: string;
  icono: string;
}

interface EnlaceMenu {
  clave: string;
  texto: string;
  icono: string;
  subenlaces?: SubenlaceMenu[];
}

interface SeccionMenu {
  titulo: string;
  enlaces: EnlaceMenu[];
}

const seccionesMenu: SeccionMenu[] = [
  {
    titulo: 'Gestión Académica',
    enlaces: [
      { clave: 'alumnos', texto: 'Gestión de estudiantes', icono: 'bi-mortarboard' },
      { clave: 'padres-encargados', texto: 'Gestión de padres o encargados', icono: 'bi-people' },
      { clave: 'calificaciones', texto: 'Control de calificaciones', icono: 'bi-journal-check' },
      { clave: 'suspensiones', texto: 'Control de suspensiones', icono: 'bi-exclamation-octagon' },
      {
        clave: 'documentacion-grupo',
        texto: 'Documentación Académica',
        icono: 'bi-file-earmark-text',
        subenlaces: [
          { clave: 'tipos-documento', texto: 'Tipos de Documento', icono: 'bi-journal-bookmark' },
          { clave: 'recepcion-documentos', texto: 'Recepción de Documentos', icono: 'bi-clipboard-check' },
          { clave: 'entrega-documentos', texto: 'Entrega de Documentos', icono: 'bi-send-check' },
        ],
      },
    ],
  },
  {
    titulo: 'Organización Escolar',
    enlaces: [
      {
        clave: 'inscripciones-grupo',
        texto: 'Gestión Inscripciones',
        icono: 'bi-pencil-square',
        subenlaces: [
          { clave: 'inscripciones', texto: 'Inscripción estudiantes', icono: 'bi-person-plus' },
          { clave: 'precios-inscripcion', texto: 'Precios de inscripción', icono: 'bi-cash-coin' },
        ],
      },
      {
        clave: 'grados-grupo',
        texto: 'Gestión de Grados',
        icono: 'bi-diagram-3',
        subenlaces: [
          { clave: 'niveles-educativos', texto: 'Niveles Educativos', icono: 'bi-layers' },
          { clave: 'grados', texto: 'Grados', icono: 'bi-signpost-split' },
          { clave: 'secciones', texto: 'Secciones', icono: 'bi-columns-gap' },
          { clave: 'secciones-de-grados', texto: 'Asignación de Secciones', icono: 'bi-diagram-2' },
        ],
      },
      { clave: 'materias', texto: 'Gestión de materias', icono: 'bi-journal-bookmark' },
      {
        clave: 'uniformes-grupo',
        texto: 'Gestión de Uniformes',
        icono: 'bi-bag-check',
        subenlaces: [
          { clave: 'uniformes', texto: 'Uniformes', icono: 'bi-bag-check' },
          { clave: 'tallas', texto: 'Tallas', icono: 'bi-rulers' },
          { clave: 'existencias-uniformes', texto: 'Existencias de Uniformes', icono: 'bi-boxes' },
        ],
      },
      { clave: 'horarios', texto: 'Gestión de horarios', icono: 'bi-calendar3' },
      { clave: 'actividades', texto: 'Gestión de actividades', icono: 'bi-stars' },
    ],
  },
  {
    titulo: 'Recepción de Estudiantes',
    enlaces: [{ clave: 'recepcion-estudiantes', texto: 'Recepción de estudiantes', icono: 'bi-door-open' }],
  },
  {
    titulo: 'Librería',
    enlaces: [
      { clave: 'editoriales', texto: 'Gestión de editoriales', icono: 'bi-building' },
      { clave: 'libros', texto: 'Gestión de libros', icono: 'bi-book' },
      { clave: 'paquetes', texto: 'Gestión de paquetes', icono: 'bi-box-seam' },
    ],
  },
  {
    titulo: 'Financiero',
    enlaces: [
      { clave: 'pagos-inscripcion', texto: 'Pago de inscripciones', icono: 'bi-credit-card' },
      { clave: 'pago-libros', texto: 'Pago de libros', icono: 'bi-journal-richtext' },
      {
        clave: 'mensualidades-grupo',
        texto: 'Mensualidades',
        icono: 'bi-calendar-check',
        subenlaces: [
          { clave: 'pago-mensualidades', texto: 'Pago de mensualidades', icono: 'bi-credit-card-2-front' },
          { clave: 'control-mensualidades', texto: 'Control de mensualidades', icono: 'bi-clipboard-data' },
        ],
      },
      { clave: 'pago-uniformes', texto: 'Pago de uniformes', icono: 'bi-bag' },
      { clave: 'pago-actividades', texto: 'Pago de actividades', icono: 'bi-ticket-perforated' },
      {
        clave: 'egresos-grupo',
        texto: 'Gestión de egresos',
        icono: 'bi-box-arrow-up-right',
        subenlaces: [
          { clave: 'tipos-egreso', texto: 'Tipos de egreso', icono: 'bi-tags' },
          { clave: 'control-egresos', texto: 'Control de egresos', icono: 'bi-cash-stack' },
        ],
      },
    ],
  },
  {
    titulo: 'Nómina y Gestión de Personal',
    enlaces: [
      {
        clave: 'empleados-grupo',
        texto: 'Gestión de empleados',
        icono: 'bi-person-badge',
        subenlaces: [
          { clave: 'cargos', texto: 'Cargos', icono: 'bi-briefcase' },
          { clave: 'tipos-empleado', texto: 'Tipos de Empleado', icono: 'bi-person-lines-fill' },
          { clave: 'empleados', texto: 'Empleados', icono: 'bi-person-badge' },
        ],
      },
      { clave: 'catedraticos', texto: 'Catedráticos', icono: 'bi-mortarboard' },
      { clave: 'salarios', texto: 'Salarios', icono: 'bi-cash-coin' },
      { clave: 'adelantos', texto: 'Adelantos', icono: 'bi-plus-circle' },
    ],
  },
  {
    titulo: 'Administración del Sistema',
    enlaces: [
      { clave: 'usuarios', texto: 'Usuarios', icono: 'bi-person' },
      { clave: 'roles', texto: 'Roles', icono: 'bi-shield-check' },
      { clave: 'permisos', texto: 'Permisos', icono: 'bi-key' },
      { clave: 'bitacora', texto: 'Bitácora', icono: 'bi-journal-text' },
    ],
  },
  {
    titulo: 'Reportería',
    enlaces: [
      { clave: 'reportes-financieros', texto: 'Reportes Financieros', icono: 'bi-cash-coin' },
      { clave: 'reportes-academicos', texto: 'Reportes Académicos', icono: 'bi-mortarboard' },
      { clave: 'reportes-administrativos', texto: 'Reportes Administrativos', icono: 'bi-clipboard-data' },
    ],
  },
];
</script>

<template>
  <div class="pagina-menu min-vh-100">
    <AvisoExito ref="refAvisoExito" />
    <aside
      class="barra-lateral position-fixed top-0 start-0 bottom-0 d-flex flex-column text-white"
      :class="{ 'barra-lateral-colapsada': !menuAbierto }"
      data-bs-theme="dark"
      aria-label="Menú principal"
    >
      <div class="d-flex align-items-center gap-3 p-3 border-bottom">
        <div class="icono-marca d-flex align-items-center justify-content-center bg-white rounded-circle overflow-hidden flex-shrink-0">
          <img :src="logoColegio" alt="Logo del colegio" class="w-100 h-100 object-fit-cover" />
        </div>

        <div class="texto-marca lh-sm fw-bold">
          Colegio Cristiano<br />Infantes del Sur
          <span class="d-block fw-semibold">Sistema Administrativo</span>
        </div>
      </div>

      <!-- Ciclo Escolar y Dashboard quedan fuera de cualquier sección/acordeón: son
           pantallas transversales (una es un concepto del que dependen varios módulos
           como Grados/Secciones/Planillas, la otra la portada general), no algo propio
           de un solo grupo. -->
      <div
        v-if="puedeVerEnlace('ciclo-escolar') || puedeVerEnlace('dashboard')"
        class="list-group list-group-flush lista-enlaces border-bottom"
      >
        <a
          v-if="puedeVerEnlace('ciclo-escolar')"
          href="#"
          class="enlace-menu list-group-item list-group-item-action d-flex align-items-center gap-2 fw-semibold small text-decoration-none"
          :class="{ active: enlaceActivo === 'ciclo-escolar' }"
          :aria-current="enlaceActivo === 'ciclo-escolar' ? 'page' : undefined"
          @click.prevent="seleccionarEnlace('ciclo-escolar')"
        >
          <i class="bi icono-enlace flex-shrink-0 text-center bi-calendar-range" aria-hidden="true"></i>
          <span>Ciclo Escolar</span>
        </a>
        <a
          v-if="puedeVerEnlace('dashboard')"
          href="#"
          class="enlace-menu list-group-item list-group-item-action d-flex align-items-center gap-2 fw-semibold small text-decoration-none"
          :class="{ active: enlaceActivo === 'dashboard' }"
          :aria-current="enlaceActivo === 'dashboard' ? 'page' : undefined"
          @click.prevent="seleccionarEnlace('dashboard')"
        >
          <i class="bi icono-enlace flex-shrink-0 text-center bi-speedometer2" aria-hidden="true"></i>
          <span>Dashboard</span>
        </a>
      </div>

      <nav id="acordeonMenu" class="navegacion-menu accordion accordion-flush flex-grow-1 overflow-y-auto">
        <div v-for="(seccion, indice) in seccionesMenuVisibles" :key="seccion.titulo" class="accordion-item">
          <h2 class="accordion-header">
            <button
              class="accordion-button collapsed text-uppercase fw-bold small py-2"
              type="button"
              data-bs-toggle="collapse"
              :data-bs-target="`#seccion-${indice}`"
              aria-expanded="false"
              :aria-controls="`seccion-${indice}`"
            >
              {{ seccion.titulo }}
            </button>
          </h2>

          <div :id="`seccion-${indice}`" class="accordion-collapse collapse" data-bs-parent="#acordeonMenu">
            <div class="accordion-body p-0">
              <div class="list-group list-group-flush lista-enlaces">
                <template v-for="enlace in seccion.enlaces" :key="enlace.clave">
                  <a
                    v-if="!enlace.subenlaces"
                    href="#"
                    class="enlace-menu list-group-item list-group-item-action d-flex align-items-center gap-2 fw-semibold small text-decoration-none"
                    :class="{ active: enlaceActivo === enlace.clave }"
                    :aria-current="enlaceActivo === enlace.clave ? 'page' : undefined"
                    @click.prevent="seleccionarEnlace(enlace.clave)"
                  >
                    <i class="bi icono-enlace flex-shrink-0 text-center" :class="enlace.icono" aria-hidden="true"></i>
                    <span>{{ enlace.texto }}</span>
                  </a>

                  <template v-else>
                    <button
                      type="button"
                      class="enlace-menu enlace-grupo list-group-item list-group-item-action d-flex align-items-center gap-2 fw-semibold small border-0 w-100"
                      :class="{ collapsed: !grupoAbierto(enlace) }"
                      data-bs-toggle="collapse"
                      :data-bs-target="`#subgrupo-${enlace.clave}`"
                      :aria-expanded="grupoAbierto(enlace)"
                      :aria-controls="`subgrupo-${enlace.clave}`"
                    >
                      <i class="bi icono-enlace flex-shrink-0 text-center" :class="enlace.icono" aria-hidden="true"></i>
                      <span class="flex-grow-1 text-start">{{ enlace.texto }}</span>
                      <i class="bi bi-chevron-down icono-flecha flex-shrink-0" aria-hidden="true"></i>
                    </button>
                    <div :id="`subgrupo-${enlace.clave}`" class="collapse" :class="{ show: grupoAbierto(enlace) }">
                      <a
                        v-for="sub in enlace.subenlaces"
                        :key="sub.clave"
                        href="#"
                        class="enlace-menu enlace-submenu list-group-item list-group-item-action d-flex align-items-center gap-2 fw-semibold small text-decoration-none"
                        :class="{ active: enlaceActivo === sub.clave }"
                        :aria-current="enlaceActivo === sub.clave ? 'page' : undefined"
                        @click.prevent="seleccionarEnlace(sub.clave)"
                      >
                        <i class="bi icono-enlace flex-shrink-0 text-center" :class="sub.icono" aria-hidden="true"></i>
                        <span>{{ sub.texto }}</span>
                      </a>
                    </div>
                  </template>
                </template>
              </div>
            </div>
          </div>
        </div>
      </nav>

      <div class="p-3 border-top">
        <div class="d-flex align-items-center gap-2">
          <div class="avatar-usuario d-flex align-items-center justify-content-center rounded-circle fw-bold flex-shrink-0">
            {{ inicialesUsuario }}
          </div>
          <div class="min-w-0">
            <div class="text-truncate fw-bold small">{{ nombreMostrar }}</div>
            <div class="text-white-50 small text-capitalize">{{ datosSesion?.rol ?? 'Sin rol' }}</div>
          </div>
        </div>

        <button
          type="button"
          class="btn btn-outline-light btn-sm w-100 d-flex align-items-center justify-content-center gap-2 mt-3"
          @click="abrirCambiarContrasena"
        >
          <i class="bi bi-key" aria-hidden="true"></i>
          <span>Cambiar contraseña</span>
        </button>

        <button
          type="button"
          class="btn btn-outline-light w-100 d-flex align-items-center justify-content-center gap-2 mt-2"
          @click="logout"
        >
          <i class="bi bi-box-arrow-left" aria-hidden="true"></i>
          <span>Salir</span>
        </button>
      </div>
    </aside>

    <main class="contenido-panel" :class="{ 'contenido-panel-expandido': !menuAbierto }">
      <div class="barra-superior d-flex align-items-center justify-content-between">
        <button
          type="button"
          class="btn boton-menu d-flex align-items-center justify-content-center flex-shrink-0"
          :aria-expanded="menuAbierto"
          aria-label="Mostrar u ocultar el menú"
          @click="menuAbierto = !menuAbierto"
        >
          <i class="bi bi-list" aria-hidden="true"></i>
        </button>

        <div
          class="ciclo-activo d-flex align-items-center gap-2 small fw-semibold"
          :class="{ 'text-danger': !cicloActivo }"
        >
          <i class="bi" :class="cicloActivo ? 'bi-calendar-range' : 'bi-exclamation-triangle'" aria-hidden="true"></i>
          <span>{{ cicloActivo ? `Ciclo Escolar ${cicloActivo.anio}` : 'Sin ciclo escolar activo' }}</span>
        </div>
      </div>
      <RouterView />
    </main>

    <CambiarContraseñaUsuario
      ref="refCambiarContrasena"
      :nombre-usuario="datosSesion?.usuario ?? null"
      :guardando="guardandoContrasena"
      :error="errorContrasena"
      @guardar="onCambiarContrasena"
    />
  </div>
</template>

<style scoped>
.pagina-menu {
  --azul: #1b3a6b;
  --dorado: #c8991a;
  --dorado-claro: #e8b830;
  --fondo: #f4f6fa;
  --ancho-menu: 240px;
  background: var(--fondo);
  font-family: 'Source Sans 3', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
}

.barra-lateral {
  z-index: 100;
  width: var(--ancho-menu);
  background: var(--azul);
  transition: transform 0.25s ease;
}

.barra-lateral-colapsada {
  transform: translateX(-100%);
}

.icono-marca {
  width: 44px;
  height: 44px;
  padding: 3px;
}

.texto-marca {
  font-family: Merriweather, Georgia, serif;
  font-size: 0.78rem;
}

.texto-marca span {
  color: var(--dorado-claro);
  font-family: 'Source Sans 3', system-ui, sans-serif;
  font-size: 0.68rem;
}

.navegacion-menu {
  --bs-accordion-bg: transparent;
  --bs-accordion-border-color: rgba(255, 255, 255, 0.1);
  --bs-accordion-btn-color: rgba(255, 255, 255, 0.55);
  --bs-accordion-active-bg: rgba(200, 153, 26, 0.15);
  --bs-accordion-active-color: #fff;
  --bs-accordion-btn-focus-box-shadow: none;
}

/* Bootstrap redeclara las variables --bs-list-group-* en .list-group,
   por eso deben sobrescribirse aquí. */
.lista-enlaces {
  --bs-list-group-bg: transparent;
  --bs-list-group-border-color: transparent;
  --bs-list-group-color: rgba(255, 255, 255, 0.72);
  --bs-list-group-active-bg: rgba(200, 153, 26, 0.15);
  --bs-list-group-active-border-color: transparent;
  --bs-list-group-active-color: #fff;
  --bs-list-group-action-hover-color: #fff;
  --bs-list-group-action-hover-bg: rgba(255, 255, 255, 0.07);
}

.enlace-menu {
  border-left: 3px solid transparent;
}

.enlace-menu.active {
  border-left-color: var(--dorado);
}

.enlace-grupo {
  cursor: pointer;
}

.icono-flecha {
  font-size: 0.7rem;
  transition: transform 0.2s ease;
}

.enlace-grupo.collapsed .icono-flecha {
  transform: rotate(-90deg);
}

.enlace-submenu {
  padding-left: 2.6rem;
  font-size: 0.85em;
}

.icono-enlace {
  width: 20px;
}

.avatar-usuario {
  width: 34px;
  height: 34px;
  background: var(--dorado);
  color: var(--azul);
}

.contenido-panel {
  min-height: 100vh;
  margin-left: var(--ancho-menu);
  transition: margin-left 0.25s ease;
}

.contenido-panel-expandido {
  margin-left: 0;
}

.barra-superior {
  height: 48px;
  padding: 0 0.75rem;
  background: #fff;
  border-bottom: 3px solid var(--dorado);
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
}

.boton-menu {
  width: 36px;
  height: 36px;
  color: var(--azul);
  font-size: 1.2rem;
}

.boton-menu:hover {
  background: var(--fondo);
}

.ciclo-activo {
  color: var(--azul);
  margin-right: 0.5rem;
}

.ciclo-activo i {
  color: var(--dorado);
}

.ciclo-activo.text-danger i {
  color: inherit;
}

/* Pantallas de laptop (ej. 1366x768): el menú se ve desproporcionado con el
   tamaño de letra pensado para monitores grandes, así que se reduce solo
   en este rango. En pantallas >= 1400px (xxl de Bootstrap) queda igual. */
@media (max-width: 1399.98px) {
  .accordion-button {
    font-size: 0.8rem;
  }

  .enlace-menu {
    font-size: 0.8rem;
  }

  .enlace-submenu {
    font-size: 0.75rem;
  }

  .texto-marca {
    font-size: 0.7rem;
  }

  .texto-marca span {
    font-size: 0.62rem;
  }
}

@media (max-width: 760px) {
  .barra-lateral {
    position: static !important;
    width: 100%;
  }

  .barra-lateral-colapsada {
    display: none;
  }

  .contenido-panel {
    margin-left: 0;
  }
}
</style>
