import { createRouter, createWebHistory, START_LOCATION } from 'vue-router';

import permisosService from '@/services/permisos.service';
import { primeraRutaPermitida } from '@/utils/rutaInicial';
import Login from '@/views/login/Login.vue';
import Menu from '@/views/menu/menu.vue';
import Dashboard from '@/views/dashboard/Dashboard.vue';
import GestionUsuarios from '@/views/gestionUsuarios/gestionUsuarios.vue';
import GestionRol from '@/views/gestionRoles/GestionRol.vue';
import GestionPermiso from '@/views/gestionPermisos/GestionPermiso.vue';
import GestionCargo from '@/views/gestionCargos/GestionCargo.vue';
import GestionTipoEmpleado from '@/views/gestionTipoEmpleado/GestionTipoEmpleado.vue';
import GestionEmpleado from '@/views/gestionEmpleados/GestionEmpleado.vue';
import GestionCatedratico from '@/views/gestionCatedraticos/GestionCatedratico.vue';
import GestionMateria from '@/views/gestionMaterias/GestionMateria.vue';
import GestionNivelEducativo from '@/views/gestionNivelEducativo/GestionNivelEducativo.vue';
import GestionGrado from '@/views/gestionGrados/GestionGrado.vue';
import GestionSeccion from '@/views/gestionSecciones/GestionSeccion.vue';
import GestionSeccionesDeGrados from '@/views/gestionSeccionesDeGrados/GestionSeccionesDeGrados.vue';
import GestionHorario from '@/views/gestionHorarios/GestionHorario.vue';
import GestionActividad from '@/views/gestionActividades/GestionActividad.vue';
import GestionLibro from '@/views/gestionLibros/GestionLibro.vue';
import Bitacora from '@/views/bitacora/Bitacora.vue';
import GestionUniforme from '@/views/gestionUniformes/GestionUniforme.vue';
import GestionTalla from '@/views/gestionTallas/GestionTalla.vue';
import GestionEditorial from '@/views/gestionEditoriales/GestionEditorial.vue';
import GestionExistenciaUniforme from '@/views/gestionExistenciasUniformes/GestionExistenciaUniforme.vue';
import GestionPagoUniforme from '@/views/gestionPagoUniformes/GestionPagoUniforme.vue';
import GestionPagoActividad from '@/views/gestionPagoActividades/GestionPagoActividad.vue';
import GestionTipoEgreso from '@/views/gestionTipoEgreso/GestionTipoEgreso.vue';
import GestionEgreso from '@/views/gestionEgresos/GestionEgreso.vue';
import GestionPagoInscripcion from '@/views/gestionPagoInscripciones/GestionPagoInscripcion.vue';
import GestionPagoLibro from '@/views/gestionPagoLibros/GestionPagoLibro.vue';
import GestionPagoMensualidad from '@/views/gestionPagoMensualidad/GestionPagoMensualidad.vue';
import ControlMensualidades from '@/views/gestionPagoMensualidad/ControlMensualidades.vue';
import GestionPrecioInscripcion from '@/views/gestionPreciosInscripcion/GestionPrecioInscripcion.vue';
import GestionPaquete from '@/views/gestionPaquetesLibros/GestionPaquete.vue';
import GestionCicloEscolar from '@/views/gestionCicloEscolar/GestionCicloEscolar.vue';
import GestionSalario from '@/views/gestionSalarios/GestionSalario.vue';
import GestionAdelanto from '@/views/gestionAdelantos/GestionAdelanto.vue';
import GestionAlumno from '@/views/gestionAlumnos/GestionAlumno.vue';
import GestionEncargado from '@/views/gestionEncargados/GestionEncargado.vue';
import GestionSuspension from '@/views/gestionSuspensiones/GestionSuspension.vue';
import GestionTipoDocumento from '@/views/gestionTiposDocumento/GestionTipoDocumento.vue';
import GestionRecepcionDocumento from '@/views/gestionRecepcionDocumentos/GestionRecepcionDocumento.vue';
import GestionEntregaDocumento from '@/views/gestionEntregaDocumentos/GestionEntregaDocumento.vue';
import GestionRecepcion from '@/views/gestionRecepcion/GestionRecepcion.vue';
import GestionInscripcion from '@/views/gestionInscripciones/GestionInscripcion.vue';
import GestionCalificacion from '@/views/gestionCalificaciones/GestionCalificacion.vue';
import ReportesFinancieros from '@/views/gestionReportes/reportesFinancieros/ReportesFinancieros.vue';
import ReportesAcademicos from '@/views/gestionReportes/reportesAcademicos/ReportesAcademicos.vue';
import ReportesAdministrativos from '@/views/gestionReportes/reportesAdministrativos/ReportesAdministrativos.vue';

// Destino de entrada: el Dashboard si tiene acceso, o si no la primera opción del menú
// permitida. Sin ninguna, se cierra la sesión y se vuelve al login, para no dejar nunca
// una pantalla en blanco.
function rutaDeEntrada() {
  const nombre = primeraRutaPermitida();
  if (nombre) {
    return { name: nombre };
  }
  sessionStorage.removeItem('token');
  permisosService.limpiar();
  return '/';
}

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'login',
      component: Login,
    },
    {
      path: '/menu',
      name: 'menu',
      component: Menu,
      children: [
        {
          path: '',
          redirect: () => rutaDeEntrada(),
        },
        {
          path: 'dashboard',
          name: 'dashboard',
          component: Dashboard,
          meta: { clave: 'dashboard', permisoModulo: 'Dashboard' },
        },
        {
          path: 'gestion-usuarios',
          name: 'gestion-usuarios',
          component: GestionUsuarios,
          meta: { clave: 'usuarios', permisoModulo: 'usuarios' },
        },
        {
          path: 'gestion-roles',
          name: 'gestion-roles',
          component: GestionRol,
          meta: { clave: 'roles', permisoModulo: 'roles' },
        },
        {
          path: 'gestion-permisos',
          name: 'gestion-permisos',
          component: GestionPermiso,
          meta: { clave: 'permisos', permisoModulo: 'permisos' },
        },
        {
          path: 'bitacora',
          name: 'bitacora',
          component: Bitacora,
          meta: { clave: 'bitacora', permisoModulo: 'bitacora' },
        },
        {
          path: 'gestion-cargos',
          name: 'gestion-cargos',
          component: GestionCargo,
          meta: { clave: 'cargos', permisoModulo: 'cargos' },
        },
        {
          path: 'gestion-tipos-empleado',
          name: 'gestion-tipos-empleado',
          component: GestionTipoEmpleado,
          meta: { clave: 'tipos-empleado', permisoModulo: 'tipos-de-empleado' },
        },
        {
          path: 'gestion-empleados',
          name: 'gestion-empleados',
          component: GestionEmpleado,
          meta: { clave: 'empleados', permisoModulo: 'empleados' },
        },
        {
          path: 'gestion-catedraticos',
          name: 'gestion-catedraticos',
          component: GestionCatedratico,
          meta: { clave: 'catedraticos', permisoModulo: 'catedraticos' },
        },
        {
          path: 'gestion-materias',
          name: 'gestion-materias',
          component: GestionMateria,
          meta: { clave: 'materias', permisoModulo: 'materias' },
        },
        {
          path: 'gestion-niveles-educativos',
          name: 'gestion-niveles-educativos',
          component: GestionNivelEducativo,
          meta: { clave: 'niveles-educativos', permisoModulo: 'nivel-educativo' },
        },
        {
          path: 'gestion-grados',
          name: 'gestion-grados',
          component: GestionGrado,
          meta: { clave: 'grados', permisoModulo: 'grados' },
        },
        {
          path: 'gestion-secciones',
          name: 'gestion-secciones',
          component: GestionSeccion,
          meta: { clave: 'secciones', permisoModulo: 'secciones' },
        },
        {
          path: 'asignacion-secciones',
          name: 'asignacion-secciones',
          component: GestionSeccionesDeGrados,
          meta: { clave: 'secciones-de-grados', permisoModulo: 'Asignacion-Secciones' },
        },
        {
          path: 'gestion-horarios',
          name: 'gestion-horarios',
          component: GestionHorario,
          meta: { clave: 'horarios', permisoModulo: 'Horarios' },
        },
        {
          path: 'gestion-inscripciones',
          name: 'gestion-inscripciones',
          component: GestionInscripcion,
          meta: { clave: 'inscripciones', permisoModulo: 'Inscripciones' },
        },
        {
          path: 'gestion-actividades',
          name: 'gestion-actividades',
          component: GestionActividad,
          meta: { clave: 'actividades', permisoModulo: 'actividades' },
        },
        {
          path: 'gestion-libros',
          name: 'gestion-libros',
          component: GestionLibro,
          meta: { clave: 'libros', permisoModulo: 'libros' },
        },
        {
          path: 'gestion-uniformes',
          name: 'gestion-uniformes',
          component: GestionUniforme,
          meta: { clave: 'uniformes', permisoModulo: 'uniformes' },
        },
        {
          path: 'gestion-editoriales',
          name: 'gestion-editoriales',
          component: GestionEditorial,
          meta: { clave: 'editoriales', permisoModulo: 'editoriales' },
        },
        {
          path: 'gestion-tallas',
          name: 'gestion-tallas',
          component: GestionTalla,
          meta: { clave: 'tallas', permisoModulo: 'tallas' },
        },
        {
          path: 'gestion-existencias-uniformes',
          name: 'gestion-existencias-uniformes',
          component: GestionExistenciaUniforme,
          meta: { clave: 'existencias-uniformes', permisoModulo: 'existencias-uniformes' },
        },
        {
          path: 'gestion-pago-uniformes',
          name: 'gestion-pago-uniformes',
          component: GestionPagoUniforme,
          meta: { clave: 'pago-uniformes', permisoModulo: 'pago-uniformes' },
        },
        {
          path: 'gestion-pago-actividades',
          name: 'gestion-pago-actividades',
          component: GestionPagoActividad,
          meta: { clave: 'pago-actividades', permisoModulo: 'pago-actividades' },
        },
        {
          path: 'gestion-tipos-egreso',
          name: 'gestion-tipos-egreso',
          component: GestionTipoEgreso,
          meta: { clave: 'tipos-egreso', permisoModulo: 'Tipos-Egreso' },
        },
        {
          path: 'gestion-egresos',
          name: 'gestion-egresos',
          component: GestionEgreso,
          meta: { clave: 'control-egresos', permisoModulo: 'Egresos' },
        },
        {
          path: 'gestion-pago-inscripciones',
          name: 'gestion-pago-inscripciones',
          component: GestionPagoInscripcion,
          meta: { clave: 'pagos-inscripcion', permisoModulo: 'pago-inscripciones' },
        },
        {
          path: 'gestion-pago-libros',
          name: 'gestion-pago-libros',
          component: GestionPagoLibro,
          meta: { clave: 'pago-libros', permisoModulo: 'pago-libros' },
        },
        {
          path: 'gestion-pago-mensualidad',
          name: 'gestion-pago-mensualidad',
          component: GestionPagoMensualidad,
          meta: { clave: 'pago-mensualidades', permisoModulo: 'pago-mensualidades' },
        },
        {
          path: 'gestion-control-mensualidades',
          name: 'gestion-control-mensualidades',
          component: ControlMensualidades,
          meta: { clave: 'control-mensualidades', permisoModulo: 'control-mensualidades' },
        },
        {
          path: 'gestion-precios-inscripcion',
          name: 'gestion-precios-inscripcion',
          component: GestionPrecioInscripcion,
          meta: { clave: 'precios-inscripcion', permisoModulo: 'precios-inscripcion' },
        },
        {
          path: 'gestion-paquetes',
          name: 'gestion-paquetes',
          component: GestionPaquete,
          meta: { clave: 'paquetes', permisoModulo: 'paquetes' },
        },
        {
          path: 'gestion-ciclo-escolar',
          name: 'gestion-ciclo-escolar',
          component: GestionCicloEscolar,
          meta: { clave: 'ciclo-escolar', permisoModulo: 'ciclo-escolar' },
        },
        {
          path: 'gestion-salarios',
          name: 'gestion-salarios',
          component: GestionSalario,
          meta: { clave: 'salarios', permisoModulo: 'salarios' },
        },
        {
          path: 'gestion-adelantos',
          name: 'gestion-adelantos',
          component: GestionAdelanto,
          meta: { clave: 'adelantos', permisoModulo: 'adelantos' },
        },
        {
          path: 'gestion-alumnos',
          name: 'gestion-alumnos',
          component: GestionAlumno,
          meta: { clave: 'alumnos', permisoModulo: 'alumnos' },
        },
        {
          path: 'gestion-encargados',
          name: 'gestion-encargados',
          component: GestionEncargado,
          meta: { clave: 'padres-encargados', permisoModulo: 'encargados' },
        },
        {
          path: 'gestion-calificaciones',
          name: 'gestion-calificaciones',
          component: GestionCalificacion,
          meta: { clave: 'calificaciones', permisoModulo: 'Calificaciones' },
        },
        {
          path: 'gestion-suspensiones',
          name: 'gestion-suspensiones',
          component: GestionSuspension,
          meta: { clave: 'suspensiones', permisoModulo: 'suspensiones' },
        },
        {
          path: 'gestion-tipos-documento',
          name: 'gestion-tipos-documento',
          component: GestionTipoDocumento,
          meta: { clave: 'tipos-documento', permisoModulo: 'tipos-de-documento' },
        },
        {
          path: 'gestion-recepcion-documentos',
          name: 'gestion-recepcion-documentos',
          component: GestionRecepcionDocumento,
          meta: { clave: 'recepcion-documentos', permisoModulo: 'recepcion-de-documentos' },
        },
        {
          path: 'gestion-entrega-documentos',
          name: 'gestion-entrega-documentos',
          component: GestionEntregaDocumento,
          meta: { clave: 'entrega-documentos', permisoModulo: 'entrega-documentos' },
        },
        {
          path: 'gestion-recepcion',
          name: 'gestion-recepcion',
          component: GestionRecepcion,
          meta: { clave: 'recepcion-estudiantes', permisoModulo: 'recepcion' },
        },
        {
          path: 'gestion-reportes-financieros',
          name: 'gestion-reportes-financieros',
          component: ReportesFinancieros,
          // Permiso de sección (módulo Reportes-Financieros, acción "ver"), independiente
          // del permiso puntual de cada reporte (ej. Pago-Uniformes/Reporte-Ingresos, que
          // decide si esa tarjeta se ve dentro de la sección). Hacen falta ambos permisos.
          meta: { clave: 'reportes-financieros', permisoModulo: 'Reportes-Financieros' },
        },
        {
          path: 'gestion-reportes-academicos',
          name: 'gestion-reportes-academicos',
          component: ReportesAcademicos,
          meta: { clave: 'reportes-academicos', permisoModulo: 'Reportes-Academicos' },
        },
        {
          path: 'gestion-reportes-administrativos',
          name: 'gestion-reportes-administrativos',
          component: ReportesAdministrativos,
          meta: { clave: 'reportes-administrativos', permisoModulo: 'Reportes-Administrativos' },
        },
      ],
    },
  ],
});

/*  PROTECCIÓN DE RUTAS */
router.beforeEach((to, from, next) => {
  const token = sessionStorage.getItem('token');

  // Si NO hay token y NO está intentando ir al login
  if (!token && to.path !== '/') {
    next('/'); // lo manda al login
  }
  // Si ya tiene token y quiere ir al login
  else if (token && to.path === '/') {
    next('/menu'); // lo manda a su pantalla de entrada (por ruta, no por nombre: ver Login.vue)
  }
  // Rutas con módulo requerido: basta con tener algún permiso de ese módulo para
  // entrar (evita entrar escribiendo la URL a mano si no tiene ninguno). Qué se
  // muestra dentro de la pantalla (tabla, botones) ya lo decide cada permiso puntual.
  else if (to.meta.permisoModulo) {
    if (permisosService.puedeModulo(to.meta.permisoModulo as string)) {
      next();
    } else if (from === START_LOCATION) {
      // Primera navegación (recarga o URL pegada): no hay pantalla previa a la que volver.
      next(rutaDeEntrada());
    } else {
      next(false);
    }
  } else {
    next(); // deja pasar normalmente
  }
});
export default router;
