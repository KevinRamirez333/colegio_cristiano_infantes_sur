/** Forma que expone GET /pagos-libros y GET /pagos-libros/:id (cabecera).
 *  ciclo_anio/ciclo_descripcion/alumnos vienen de JOIN/subconsulta solo para mostrarlos
 *  en el listado (mismo patrón que gestionPagoInscripciones/tipos.ts). */
export interface PagoLibro {
  id_pago_libro: number;
  id_encargado: number;
  id_ciclo: number;
  fecha: string;
  total: number;
  estado: 'activo' | 'inactivo';
  encargado: string;
  ciclo_anio: number;
  ciclo_descripcion: string | null;
  // Nombres de los alumnos del detalle, separados por coma.
  alumnos: string | null;
}

/** Una línea del detalle de un pago ya guardado. `nombre` es el nombre del libro si
 *  tipo='libro', o el nombre del paquete si tipo='paquete' (COALESCE en el backend). */
export interface DetallePagoLibro {
  id_detalle: number;
  id_pago_libro: number;
  id_alumno: string;
  tipo: 'libro' | 'paquete';
  id_libro: number | null;
  id_paquete: number | null;
  precio_unitario: number;
  subtotal: number;
  alumno: string;
  nombre: string;
}

export interface PagoLibroConDetalle extends PagoLibro {
  detalle: DetallePagoLibro[];
}

/** Encargado disponible para elegir en el modal de creación (GET /encargados). */
export interface EncargadoOpcion {
  id_encargado: number;
  nombre: string;
  apellido: string;
  dpi: string;
}

/** Alumno de un encargado (GET /encargados/:id/alumnos). */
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

/** Encargado vinculado a un alumno (GET /alumnos/:id/encargados). Un alumno puede
 *  tener más de uno (ej. padre y madre) — el modal deja elegir cuál si aplica. */
export interface EncargadoDeAlumno {
  id_encargado: number;
  nombre: string;
  apellido: string;
  telefono?: string | null;
  estado: 'activo' | 'inactivo';
}

/** Ciclo escolar (GET /ciclo-escolar). Solo se usa el ciclo ACTIVO (no es seleccionable:
 *  no puede haber más de uno activo a la vez), igual que en Pago-Inscripciones. */
export interface CicloOpcion {
  id_ciclo: number;
  anio: number;
  descripcion: string | null;
  estado: 'activo' | 'cerrado';
}

/** Inscripción (GET /inscripciones), usada SOLO para resolver el grado del alumno
 *  elegido en el ciclo activo — no se crea un endpoint nuevo para esto. */
export interface InscripcionResumen {
  id_inscripcion: number;
  id_alumno: string;
  id_ciclo: number;
  id_grado: number;
  grado: string;
  estado: 'activo' | 'inactivo';
}

/** Libro del catálogo general (GET /libros), con precio y existencias. Se cruza contra
 *  GET /grados/:id/libros (que solo trae id_libro/nombre/estado del vínculo) para saber
 *  el precio de cada libro disponible para el grado del alumno, sin tocar ese endpoint. */
export interface LibroCatalogo {
  id_libro: number;
  nombre: string;
  monto: number;
  existencias: number;
  estado: 'activo' | 'inactivo';
}

/** Forma que expone GET /grados/:id/libros: solo el vínculo libro-grado, sin precio. */
export interface LibroDeGradoVinculo {
  id_libro: number;
  nombre: string;
  estado?: 'activo' | 'inactivo';
}

/** Paquete del catálogo (GET /paquetes), ya con `monto` calculado por el backend
 *  (suma de sus libros activos). */
export interface PaqueteOpcion {
  id_paquete: number;
  id_grado: number;
  nombre: string;
  estado: 'activo' | 'inactivo';
  monto: number;
}

/** Libro disponible dentro de un bloque de alumno, ya cruzado con su precio/existencias. */
export interface LibroSeleccionable {
  id_libro: number;
  nombre: string;
  monto: number;
  existencias: number;
}

/** Bloque editable por alumno dentro del modal de creación. Un alumno puede comprar
 *  varios libros sueltos O un paquete completo, nunca ambos a la vez. */
export interface BloqueAlumnoFormulario {
  id_alumno: string;
  idGrado: number | null;
  gradoNombre: string | null;
  // true una vez que se intentó resolver el grado (haya encontrado o no una
  // inscripción activa) — distingue "todavía no se buscó" de "se buscó y no hay".
  gradoResuelto: boolean;
  resolviendoGrado: boolean;
  librosDelGrado: LibroSeleccionable[];
  librosSeleccionados: number[];
  quiereTodoElPaquete: boolean;
  paquetesDelGrado: PaqueteOpcion[];
  idPaqueteElegido: number | null;
}

/** Una línea del payload que espera POST /pagos-libros. */
export interface LineaDetalleNuevoPagoLibro {
  id_alumno: string;
  tipo: 'libro' | 'paquete';
  id_libro?: number;
  id_paquete?: number;
}

/** Filtros que arma el modal de reporte para GET /pagos-libros/reportes/ingresos. */
export interface FiltrosReportePagoLibro {
  idCiclo: number;
  fechaInicio: string;
  fechaFin: string;
}

/** Payload que espera POST /pagos-libros. */
export interface DatosNuevoPagoLibro {
  id_encargado: number;
  id_ciclo: number;
  fecha: string;
  /** Solo cuando la fecha no es hoy; queda en la bitácora. */
  motivo_bitacora?: string;
  detalle: LineaDetalleNuevoPagoLibro[];
}
