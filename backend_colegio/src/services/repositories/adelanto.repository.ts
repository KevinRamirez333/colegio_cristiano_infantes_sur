import { Adelanto } from './domain/adelanto';
import { HistorialAnulacion } from './domain/historialAnulacion';
import { InfoAutorBitacora } from './domain/bitacora';

// Lo único que se puede editar de un adelanto: el empleado y la fecha no cambian (si el
// empleado está mal se anula el adelanto y se crea otro).
export type DatosEditablesAdelanto = Pick<Adelanto, 'monto_total' | 'motivo'>;

export interface AdelantoRepository {
  crear(adelanto: Adelanto, infoAutor: InfoAutorBitacora, motivoBitacora: string | null): Promise<number>;
  obtenerAdelantosPorCiclo(idCiclo: number): Promise<Adelanto[]>;
  obtenerAdelantoPorId(id: number): Promise<Adelanto | null>;
  obtenerPendientesPorEmpleado(idEmpleado: number): Promise<Adelanto[]>;
  obtenerSaldoPendienteTotalPorEmpleado(idEmpleado: number, excluirId?: number): Promise<number>;
  actualizar(
    id: number,
    datos: DatosEditablesAdelanto,
    infoAutor: InfoAutorBitacora,
    motivoBitacora: string,
  ): Promise<void>;
  actualizarSaldo(
    id: number,
    nuevoSaldo: number,
    nuevoEstado: 'pendiente' | 'descontado',
  ): Promise<void>;
  anular(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void>;
  obtenerHistorialAnulacion(idAdelanto: number): Promise<HistorialAnulacion[]>;
  obtenerAdelantosParaReporte(fechaInicio: string, fechaFin: string, idCiclo: number): Promise<Adelanto[]>;
}
