import { Empleado } from './domain/empleado';

// Fila para el reporte "Personal por Cargo o Tipo de Empleado": trae id_cargo/id_tipo
// (no solo el nombre) porque el modo "todos" agrupa varias tablas por esos ids, mismo
// criterio que FilaMateriaGradoReporte.
export interface FilaEmpleadoParaReporte {
  id_cargo: number;
  id_tipo: number;
  nombre: string;
  apellido: string;
  cargo: string;
  tipo: string;
  telefono: string;
  fecha_ingreso: string | Date | null;
  estado: 'activo' | 'inactivo';
}

// idCargo filtra un cargo puntual; idTipo filtra un tipo puntual. El service arma la
// combinación correcta (nunca manda ambos a la vez), el repository solo aplica el que
// reciba.
export interface FiltroEmpleadosReporte {
  idCargo?: number;
  idTipo?: number;
}

export interface EmpleadoRepository {
  crearEmpleado(empleado: Empleado): Promise<number>;
  obtenerEmpleados(): Promise<Empleado[]>;
  obtenerEmpleadoPorId(id: number): Promise<Empleado | null>;
  desactivarEmpleado(id: number): Promise<void>;
  activarEmpleado(id: number): Promise<void>;
  actualizarEmpleado(id: number, empleado: Empleado): Promise<void>;
  obtenerEmpleadosParaReporte(filtro: FiltroEmpleadosReporte): Promise<FilaEmpleadoParaReporte[]>;
}
