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

// Siempre una única tabla: cuando se eligió un cargo/tipo puntual la columna de ese
// mismo criterio se omite en el PDF (el título ya lo indica); cuando el filtro es
// "todos" se listan todos los empleados juntos y se muestran ambas columnas (Cargo y
// Tipo) para poder distinguirlos dentro de la misma tabla.
export interface DatosReportePersonal {
  criterio: 'cargo' | 'tipo_empleado';
  esTodos: boolean;
  titulo: string;
  empleados: EmpleadoReporte[];
}
