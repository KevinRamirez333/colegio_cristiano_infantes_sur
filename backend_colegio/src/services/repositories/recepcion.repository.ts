import { RecepcionSemanal } from './domain/recepcionSemanal';
import { DetalleRecepcion } from './domain/detalleRecepcion';
import { HistorialAnulacion } from './domain/historialAnulacion';
import { InfoAutorBitacora } from './domain/bitacora';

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
  crearRecepcion(recepcion: RecepcionSemanal, infoAutor: InfoAutorBitacora): Promise<number>;
  obtenerRecepcionesPorCiclo(idCiclo: number): Promise<RecepcionSemanal[]>;
  obtenerRecepcionPorId(id: number): Promise<RecepcionSemanal | null>;
  actualizarRecepcion(id: number, recepcion: RecepcionSemanal, infoAutor: InfoAutorBitacora): Promise<void>;
  anularRecepcion(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void>;
  obtenerHistorialAnulacion(idRecepcion: number): Promise<HistorialAnulacion[]>;
  obtenerCatedraticosDeRecepcion(idRecepcion: number): Promise<DetalleRecepcion[]>;
  asignarCatedraticoARecepcion(
    idRecepcion: number,
    idEmpleado: number,
    turno: string,
    infoAutor: InfoAutorBitacora,
  ): Promise<void>;
  desvincularCatedraticoDeRecepcion(
    idRecepcion: number,
    idEmpleado: number,
    infoAutor: InfoAutorBitacora,
  ): Promise<void>;
  obtenerTurnosParaReporte(fechaInicio: string, fechaFin: string): Promise<FilaTurnoRecepcionReporte[]>;
}
