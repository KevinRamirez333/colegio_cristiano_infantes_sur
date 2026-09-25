import { RecepcionSemanal } from './domain/recepcionSemanal';
import { DetalleRecepcion } from './domain/detalleRecepcion';

// Fila para el reporte "Turnos de Recepción": trae el nombre del catedrático ya
// resuelto (JOIN con empleados) porque el PDF se arma en el servidor, mismo criterio
// que FilaSuspensionParaReporte. Solo incluye detalle_recepcion.estado = 1 (catedráticos
// vigentes esa semana); una semana sin ninguno simplemente no aparece en el resultado.
export interface FilaTurnoRecepcionReporte {
  id_recepcion: number;
  semana_inicio: string | Date;
  semana_fin: string | Date;
  nombre: string;
  apellido: string;
  turno: 'entrada' | 'salida' | 'ambos';
}

export interface RecepcionRepository {
  crearRecepcion(recepcion: RecepcionSemanal): Promise<number>;
  obtenerRecepcionesPorCiclo(idCiclo: number): Promise<RecepcionSemanal[]>;
  obtenerRecepcionPorId(id: number): Promise<RecepcionSemanal | null>;
  actualizarRecepcion(id: number, recepcion: RecepcionSemanal): Promise<void>;
  activarRecepcion(id: number): Promise<void>;
  anularRecepcion(id: number): Promise<void>;
  obtenerCatedraticosDeRecepcion(idRecepcion: number): Promise<DetalleRecepcion[]>;
  asignarCatedraticoARecepcion(idRecepcion: number, idEmpleado: number, turno: string): Promise<void>;
  desvincularCatedraticoDeRecepcion(idRecepcion: number, idEmpleado: number): Promise<void>;
  obtenerTurnosParaReporte(fechaInicio: string, fechaFin: string): Promise<FilaTurnoRecepcionReporte[]>;
}
