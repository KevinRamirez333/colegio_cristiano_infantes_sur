/** Forma que expone GET /pagos-mensualidades y GET /pagos-mensualidades/:id (cabecera).
 *  ciclo_anio/ciclo_descripcion no se guardan en pagos_mensualidades: vienen de un JOIN
 *  contra ciclo_escolar solo para mostrarlos en el listado (igual que en pagos-inscripciones). */
export interface PagoMensualidad {
  id_pago_mensualidad: number;
  id_encargado: number;
  id_ciclo: number;
  numero_comprobante: string;
  fecha: string;
  total: number;
  estado: 'activo' | 'inactivo';
  encargado: string;
  ciclo_anio: number;
  ciclo_descripcion: string | null;
  // Nombres de los alumnos del detalle, separados por coma.
  alumnos: string | null;
  // Números de mes pagados, separados por coma y en orden ("1,2,3").
  meses: string | null;
}

/** Respuesta de GET /pagos-mensualidades: una página de pagos más los totales con los filtros aplicados. */
export interface PaginaPagosMensualidad {
  pagos: PagoMensualidad[];
  total: number;
  totales_por_estado: { activo: number; inactivo: number };
  pagina: number;
  por_pagina: number;
}

/** Una línea del detalle de un pago ya guardado. */
export interface DetallePagoMensualidad {
  id_detalle: number;
  id_pago_mensualidad: number;
  id_alumno: string;
  id_inscripcion: number;
  mes: number;
  anio: number;
  monto_pagado: number;
  alumno: string;
  grado: string;
  seccion: string;
}

export interface PagoMensualidadConDetalle extends PagoMensualidad {
  detalle: DetallePagoMensualidad[];
}

/** Encargado disponible para elegir en el modal de creación (GET /encargados). */
export interface EncargadoOpcion {
  id_encargado: number;
  nombre: string;
  apellido: string;
  dpi: string;
}

/** Alumno de un encargado (GET /encargados/:id/alumnos). No trae grado/inscripción: eso
 *  se resuelve cruzando con el catálogo de inscripciones del ciclo activo (ver
 *  InscripcionActivaOpcion) porque solo se puede cobrar mensualidad a un alumno
 *  actualmente inscrito. */
export interface AlumnoDeEncargado {
  id_alumno: string;
  nombre: string;
  apellido: string;
  estado?: 'activo' | 'inactivo';
}

/** Catálogo de alumnos (GET /alumnos/selector, ya filtrado a activos), para el modo
 *  "buscar por alumno" del modal de creación (cuando no se tiene a mano el nombre del
 *  encargado). */
export interface AlumnoOpcion {
  id_alumno: string;
  nombre: string;
  apellido: string;
}

/** Encargado vinculado a un alumno (GET /alumnos/:id/encargados). */
export interface EncargadoDeAlumno {
  id_encargado: number;
  nombre: string;
  apellido: string;
  telefono?: string | null;
  estado: 'activo' | 'inactivo';
}

/** Inscripción activa del ciclo escolar activo (GET /inscripciones). Es lo único que
 *  trae id_inscripcion + id_grado a partir de un id_alumno: un alumno sin fila aquí
 *  no tiene inscripción vigente este ciclo y no se le puede cobrar mensualidad. */
export interface InscripcionActivaOpcion {
  id_inscripcion: number;
  id_alumno: string;
  id_grado: number;
  grado: string;
  id_grado_seccion: number;
  seccion: string;
}

/** Catálogo de grados (GET /grados/selector, ya filtrado a activos), para resolver el
 *  nivel educativo de cada alumno (id_grado -> id_nivel -> nivel_educativo.monto_mensual). */
export interface GradoCatalogo {
  id_grado: number;
  id_nivel: number;
  nombre: string;
  nivel: string;
}

/** Catálogo de niveles educativos (GET /niveles-educativos): monto_mensual vigente. */
export interface NivelEducativoOpcion {
  id_nivel: number;
  nombre: string;
  monto_mensual: number;
  estado: 'activo' | 'inactivo';
}

/** Ciclo escolar (GET /ciclo-escolar). Solo para mostrar cuál es el activo (de solo
 *  lectura en el modal de creación): el backend siempre usa el ciclo activo, nunca se
 *  manda id_ciclo desde aquí. */
export interface CicloOpcion {
  id_ciclo: number;
  anio: number;
  descripcion: string | null;
  fecha_inicio: string;
  fecha_fin: string;
  estado: 'activo' | 'cerrado';
}

/** Mes pendiente de pago para una inscripción, dentro del ciclo activo
 *  (GET /pagos-mensualidades/meses-pendientes/:idInscripcion). */
export interface MesPendiente {
  mes: number;
  anio: number;
}

/** Fila del modal de creación: un alumno con los meses que se le quieren cobrar en
 *  este recibo. mesesElegidos guarda claves `mes-anio` (string) para poder usarlas
 *  como key de checkbox sin depender de igualdad de objetos. */
export interface LineaMensualidadFormulario {
  id_alumno: string;
  id_inscripcion: number | null;
  id_grado: number | null;
  mesesDisponibles: MesPendiente[];
  mesesElegidos: Set<string>;
  cargandoMeses: boolean;
  sinInscripcionActiva: boolean;
}

/** Payload que espera POST /pagos-mensualidades. */
export interface DatosNuevoPagoMensualidad {
  id_encargado: number;
  numero_comprobante: string;
  fecha: string;
  /** Solo cuando la fecha no es hoy; queda en la bitácora. */
  motivo_bitacora?: string;
  detalle: {
    id_alumno: string;
    id_inscripcion: number;
    mes: number;
  }[];
}

/** Fila del reporte de control de mensualidades (GET /pagos-mensualidades/control). */
export interface ControlMensualidadFila {
  id_inscripcion: number;
  id_alumno: string;
  alumno: string;
  id_grado: number;
  grado: string;
  id_seccion: number;
  seccion: string;
  estado: 'pagado' | 'pendiente';
  monto_pagado: number | null;
  fecha: string | null;
  meses_pagados: number;
}

/** Catálogo de secciones vinculadas a cada grado en el ciclo activo (GET
 *  /asignacion-secciones?id_ciclo=X, remapeando su campo `seccion` a `nombre`), para el
 *  filtro en cascada Grado -> Sección de Control de Mensualidades. No es el listado
 *  plano de /secciones (el catálogo de nombres "A"/"B"/"C"). */
export interface SeccionOpcion {
  id_grado_seccion: number;
  id_grado: number;
  nombre: string;
  estado: 'activo' | 'inactivo';
}

/** Filtros que arma el modal de reporte para GET /pagos-mensualidades/reportes/ingresos. */
export interface FiltrosReportePagoMensualidad {
  idCiclo: number;
  fechaInicio: string;
  fechaFin: string;
}

/** Filtros que arma el modal de reporte de solvencia para GET
 *  /pagos-mensualidades/reportes/solvencia. El rango de meses (enero a octubre) es
 *  fijo en el backend, no se elige aquí. */
export interface FiltrosReporteSolvenciaMensualidad {
  idAlumno: string;
  idCiclo: number;
}
