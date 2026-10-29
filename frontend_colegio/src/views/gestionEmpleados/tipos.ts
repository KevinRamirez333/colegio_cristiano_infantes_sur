/** Forma que expone GET /empleados. En la BD `estado` es un booleano (tinyint 0/1); el backend lo traduce a 'activo' | 'inactivo'. */
export interface Empleado {
  id_empleado: number;
  id_tipo: number;
  id_cargo: number;
  nombre: string;
  apellido: string;
  dpi: string | null;
  nit: string | null;
  direccion: string;
  telefono: string;
  fecha_ingreso: string | null;
  salario_base: number;
  estado: 'activo' | 'inactivo';
  tipo: string;
  cargo: string;
}

/** Forma que expone GET /tipos-empleado (solo lo que necesita el selector de este módulo). */
export interface TipoEmpleadoDisponible {
  id_tipo: number;
  nombre: string;
  estado: 'activo' | 'inactivo';
}

/** Forma que expone GET /cargos (solo lo que necesita el selector de este módulo). */
export interface CargoDisponible {
  id_cargo: number;
  nombre: string;
  estado: 'activo' | 'inactivo';
}

/** Datos que emite el modal de creación (CrearEmpleado.vue). */
export interface DatosNuevoEmpleado {
  id_tipo: number | null;
  id_cargo: number | null;
  nombre: string;
  apellido: string;
  dpi: string;
  nit: string;
  direccion: string;
  telefono: string;
  fecha_ingreso: string;
  salario_base: number | null;
}

/** Datos que emite el modal de edición (EditarEmpleado.vue). */
export interface DatosEdicionEmpleado {
  id_empleado: number;
  id_tipo: number | null;
  id_cargo: number | null;
  nombre: string;
  apellido: string;
  dpi: string;
  nit: string;
  direccion: string;
  telefono: string;
  fecha_ingreso: string;
  salario_base: number | null;
  /** Obligatorio solo si cambió el salario base (afecta las planillas futuras). */
  motivo_bitacora: string;
}

/** Filtros que arma el modal de reporte para GET /empleados/reportes/colaboradores.
 *  criterio 'cargo': idCargo null = todos los cargos. criterio 'tipo_empleado': idTipo
 *  null = todos los tipos. */
export interface FiltrosReporteColaboradores {
  criterio: 'cargo' | 'tipo_empleado';
  idCargo: number | null;
  idTipo: number | null;
}
