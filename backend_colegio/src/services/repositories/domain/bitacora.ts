export type AccionBitacora = 'INSERT' | 'UPDATE' | 'DELETE' | 'ANULACION';

// Valores exactos que se guardan en bitacora.tabla_afectada (nombre real de la tabla de la BD).
// El historial por registro busca por esta misma cadena, por eso no se escribe a mano en cada
// repositorio. Agregar aquí cada tabla al incluirla en la bitácora.
export const TABLAS_BITACORA = {
  LIBROS: 'libros',
  LIBRO_GRADO: 'libro_grado',
  ACTIVIDADES: 'actividades',
  UNIFORMES: 'uniformes',
  NIVEL_EDUCATIVO: 'nivel_educativo',
  PRECIOS_INSCRIPCION: 'precios_inscripcion',
  DESCUENTO_INSCRIPCION: 'descuento_inscripcion',
  ADELANTOS: 'adelantos',
  CICLO_ESCOLAR: 'ciclo_escolar',
  PAGOS_MENSUALIDADES: 'pagos_mensualidades',
  CALIFICACIONES: 'calificaciones',
  PAGOS_LIBROS: 'pagos_libros',
  PAGOS_UNIFORMES: 'pagos_uniformes',
  PAGO_INSCRIPCIONES: 'pago_inscripciones',
  PAGOS_ACTIVIDADES: 'pagos_actividades',
  EGRESOS: 'egresos',
  USUARIOS: 'usuarios',
  USUARIO_PERMISO: 'usuario_permiso',
  ROLES: 'roles',
  ROL_PERMISO: 'rol_permiso',
  PERMISOS: 'permisos',
  TIPOS_EGRESO: 'tipos_egreso',
  PLANILLAS: 'planillas',
  CARGOS: 'cargos',
  CARGO_CATEDRATICO: 'cargo_catedratico',
  TIPOS_EMPLEADO: 'tipos_empleado',
  TIPO_EMPLEADO_CARGO: 'tipo_empleado_cargo',
  EMPLEADOS: 'empleados',
  CATEDRATICOS: 'catedraticos',
  RECEPCION_SEMANAL: 'recepcion_semanal',
  DETALLE_RECEPCION: 'detalle_recepcion',
  SECCIONES: 'secciones',
  EDITORIAL_LIBRO: 'editorial_libro',
  TIPO_DOCUMENTO: 'tipo_documento',
  TALLAS: 'tallas',
  MATERIAS: 'materias',
  GRADOS: 'grados',
  MATERIA_GRADO: 'materia_grado',
  UNIFORME_TALLA: 'uniforme_talla',
  PAQUETES: 'paquetes',
  PAQUETE_LIBROS: 'paquete_libros',
  ALUMNOS: 'alumnos',
  ALUMNO_ENCARGADO: 'alumno_encargado',
  ENCARGADOS: 'encargados',
  INSCRIPCIONES: 'inscripciones',
  GRADO_SECCION: 'grado_seccion',
  ASIGNACIONES_DOCENTE: 'asignaciones_docente',
  HORARIOS: 'horarios',
  SUSPENSIONES: 'suspensiones',
  ENTREGA_DOCUMENTOS: 'entrega_documentos',
  RECEPCION_DOCUMENTOS: 'recepcion_documentos',
} as const;

export type TablaBitacora = (typeof TABLAS_BITACORA)[keyof typeof TABLAS_BITACORA];

// Valores que se guardan en bitacora.proceso: es el texto que ve el administrador en la
// pantalla de Bitácora y en su filtro por proceso.
export const PROCESOS_BITACORA = {
  LIBROS: 'Libros',
  ACTIVIDADES: 'Actividades',
  UNIFORMES: 'Uniformes',
  NIVELES_EDUCATIVOS: 'Niveles Educativos',
  PRECIOS_INSCRIPCION: 'Precios de Inscripción',
  DESCUENTO_INSCRIPCION: 'Descuento de Inscripción',
  ADELANTOS: 'Adelantos',
  CICLO_ESCOLAR: 'Ciclo Escolar',
  PAGOS_MENSUALIDADES: 'Pagos de Mensualidades',
  CALIFICACIONES: 'Calificaciones',
  PAGOS_LIBROS: 'Pagos de Libros',
  PAGOS_UNIFORMES: 'Pagos de Uniformes',
  PAGOS_INSCRIPCION: 'Pagos de Inscripción',
  PAGOS_ACTIVIDADES: 'Pagos de Actividades',
  EGRESOS: 'Egresos',
  USUARIOS: 'Usuarios',
  ROLES: 'Roles',
  PERMISOS: 'Permisos',
  TIPOS_EGRESO: 'Tipos de Egreso',
  PLANILLAS: 'Planillas',
  CARGOS: 'Cargos',
  TIPOS_EMPLEADO: 'Tipos de Empleado',
  EMPLEADOS: 'Empleados',
  CATEDRATICOS: 'Catedráticos',
  RECEPCION: 'Recepción',
  SECCIONES: 'Secciones',
  EDITORIALES: 'Editoriales',
  TIPOS_DOCUMENTO: 'Tipos de Documento',
  TALLAS: 'Tallas',
  MATERIAS: 'Materias',
  GRADOS: 'Grados',
  EXISTENCIAS_UNIFORMES: 'Existencias de Uniformes',
  PAQUETES: 'Paquetes de Libros',
  ALUMNOS: 'Alumnos',
  ENCARGADOS: 'Encargados',
  INSCRIPCIONES: 'Inscripciones',
  ASIGNACION_SECCIONES: 'Asignación de Secciones',
  ASIGNACIONES_DOCENTE: 'Asignaciones Docentes',
  HORARIOS: 'Horarios',
  SUSPENSIONES: 'Suspensiones',
  ENTREGA_DOCUMENTOS: 'Entrega de Documentos',
  RECEPCION_DOCUMENTOS: 'Recepción de Documentos',
} as const;

export type ProcesoBitacora = (typeof PROCESOS_BITACORA)[keyof typeof PROCESOS_BITACORA];

// Quién hizo la acción y desde dónde. Se arma una vez por petición (obtenerInfoAutorBitacora)
// y se pasa hacia el repositorio, igual que hoy se pasa idUsuario.
export interface InfoAutorBitacora {
  id_usuario: number;
  direccion_ip: string | null;
  dispositivo: string | null;
}
//	Lo que se registrara en la bitácora
export interface EntradaBitacora extends InfoAutorBitacora {
  tabla_afectada: TablaBitacora;
  registro_id: string | number;
  descripcion_resumen: string | null;
  proceso: ProcesoBitacora;
  accion: AccionBitacora;
  motivo?: string | null;
  datos_anteriores?: Record<string, unknown> | null;
  datos_nuevos?: Record<string, unknown> | null;
}
// Lo que se obtiene de la bitácora
export interface RegistroBitacora {
  id_bitacora: number;
  id_usuario: number;
  usuario: string;
  descripcion_resumen: string | null;
  proceso: ProcesoBitacora;
  accion: AccionBitacora;
  motivo: string | null;
  datos_anteriores: Record<string, unknown> | null;
  datos_nuevos: Record<string, unknown> | null;
  direccion_ip: string | null;
  dispositivo: string | null;
  creado_en: string;
}

export interface FiltrosBitacora {
  proceso?: string;
  accion?: AccionBitacora;
  texto?: string;
  fecha_desde?: string; // YYYY-MM-DD
  fecha_hasta?: string; // YYYY-MM-DD
  pagina: number;
  por_pagina: number;
}

export type TotalesPorAccion = Record<AccionBitacora, number>;

export interface PaginaBitacora {
  registros: RegistroBitacora[];
  total: number;
  totales_por_accion: TotalesPorAccion;
  pagina: number;
  por_pagina: number;
}
