import { Empleado } from './domain/empleado';
import { InfoAutorBitacora } from './domain/bitacora';

// Fila para el selector de empleados (/empleados/selector): solo lo mínimo que necesitan
// los buscadores de adelantos, entrega-documentos y usuarios, sin el resto de datos
// sensibles del empleado (dpi, nit, direccion, telefono, salario_base). Ya viene
// filtrado solo a empleados activos, por eso no trae el campo estado.
export interface EmpleadoSelector {
  id_empleado: number;
  nombre: string;
  apellido: string;
}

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
  // Crear, editar y cambiar el estado también mantienen la tabla catedraticos al día dentro de la
  // misma transacción (según cargo_catedratico) y dejan su entrada en la bitácora.
  crearEmpleado(empleado: Empleado, infoAutor: InfoAutorBitacora): Promise<number>;
  obtenerEmpleados(): Promise<Empleado[]>;
  obtenerEmpleadosSelector(): Promise<EmpleadoSelector[]>;
  obtenerEmpleadoPorId(id: number): Promise<Empleado | null>;
  desactivarEmpleado(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void>;
  activarEmpleado(id: number, infoAutor: InfoAutorBitacora): Promise<void>;
  // `motivoCambio` es obligatorio solo si cambia el salario base.
  actualizarEmpleado(
    id: number,
    empleado: Empleado,
    infoAutor: InfoAutorBitacora,
    motivoCambio: string | null,
  ): Promise<void>;
  obtenerEmpleadosParaReporte(filtro: FiltroEmpleadosReporte): Promise<FilaEmpleadoParaReporte[]>;
}
