import permisosService from '@/services/permisos.service';

// Terminología del menú: cada sección desplegable (Gestión Académica, Financiero…) es un
// "módulo"; cada opción dentro de ella (Pago de libros, Usuarios…) es un "proceso".
// OJO: en el código, los nombres `modulo`, `puedeModulo` y `permisoModulo` guardan el
// nombre del PROCESO (ej. 'alumnos'), no el de la sección del menú.

export interface SubenlaceMenu {
  clave: string;
  texto: string;
  icono: string;
}

export interface EnlaceMenu {
  clave: string;
  texto: string;
  icono: string;
  subenlaces?: SubenlaceMenu[];
}

export interface SeccionMenu {
  titulo: string;
  enlaces: EnlaceMenu[];
}

// Relaciona cada clave del menú con el nombre de ruta que le corresponde.
// Los enlaces sin ruta todavía no navegan, solo quedan pendientes de implementar.
export const rutaPorClave: Record<string, string> = {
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
export const permisoModuloPorClave: Record<string, string> = {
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

export const seccionesMenu: SeccionMenu[] = [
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
      { clave: 'inscripciones', texto: 'Asignación de estudiantes', icono: 'bi-person-plus' },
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
      {
        clave: 'inscripciones-grupo',
        texto: 'Inscripciones',
        icono: 'bi-pencil-square',
        subenlaces: [
          { clave: 'pagos-inscripcion', texto: 'Pago de inscripciones', icono: 'bi-credit-card' },
          { clave: 'precios-inscripcion', texto: 'Precios de inscripción', icono: 'bi-cash-coin' },
        ],
      },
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

// Un enlace con ruta real solo se muestra si hay algún permiso de su proceso.
// Los que aún no tienen ruta son vista previa de módulos planeados y siguen visibles.
export function puedeVerEnlace(clave: string): boolean {
  return !rutaPorClave[clave] || permisosService.puedeModulo(permisoModuloPorClave[clave] ?? clave);
}
