import { Adelanto } from './domain/adelanto';
import { HistorialAnulacion } from './domain/historialAnulacion';
import { InfoAutorBitacora } from './domain/bitacora';

export interface AdelantoRepository {
  crear(adelanto: Adelanto): Promise<number>;
  obtenerAdelantosPorCiclo(idCiclo: number): Promise<Adelanto[]>;
  obtenerAdelantoPorId(id: number): Promise<Adelanto | null>;
  obtenerPendientesPorEmpleado(idEmpleado: number): Promise<Adelanto[]>;
  obtenerSaldoPendienteTotalPorEmpleado(idEmpleado: number, excluirId?: number): Promise<number>;
  actualizar(id: number, adelanto: Adelanto): Promise<void>;
  actualizarSaldo(
    id: number,
    nuevoSaldo: number,
    nuevoEstado: 'pendiente' | 'descontado',
  ): Promise<void>;
  anular(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void>;
  obtenerHistorialAnulacion(idAdelanto: number): Promise<HistorialAnulacion[]>;
  obtenerAdelantosParaReporte(fechaInicio: string, fechaFin: string, idCiclo: number): Promise<Adelanto[]>;
}
