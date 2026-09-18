// criterio 'cargo': idCargo requerido, null (a nivel de filtro) = todos los cargos.
// criterio 'tipo_empleado': idTipo requerido, null = todos los tipos.
export interface FiltroReportePersonal {
  criterio: 'cargo' | 'tipo_empleado';
  idCargo: number | null;
  idTipo: number | null;
}

export interface EmpleadoReporte {
  nombreCompleto: string;
  cargo: string;
  tipo: string;
  telefono: string;
  fechaIngreso: string | Date | null;
  estado: 'activo' | 'inactivo';
}

// Una tabla por cargo (o por tipo) cuando el filtro es "todos" (solo se listan los que
// realmente tienen personal asignado); un único elemento cuando se eligió un cargo/tipo
// puntual, mismo criterio que TablaGradoReporteMaterias.
export interface TablaPersonalReporte {
  titulo: string;
  empleados: EmpleadoReporte[];
}

export interface DatosReportePersonal {
  criterio: 'cargo' | 'tipo_empleado';
  tablas: TablaPersonalReporte[];
}
