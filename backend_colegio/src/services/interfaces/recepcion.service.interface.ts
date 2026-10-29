import { RecepcionSemanal } from '../repositories/domain/recepcionSemanal';
import { DetalleRecepcion } from '../repositories/domain/detalleRecepcion';
import { HistorialAnulacion } from '../repositories/domain/historialAnulacion';
import { InfoAutorBitacora } from '../repositories/domain/bitacora';
import { DatosReporteTurnosRecepcion } from './reportes/reportesAdministrativos/reportesRecepcion/turnosRecepcion/datosReporteTurnosRecepcion';

export interface RecepcionServiceInterface {
  crearRecepcion(recepcion: RecepcionSemanal, infoAutor: InfoAutorBitacora): Promise<number>;
  obtenerRecepciones(): Promise<RecepcionSemanal[]>;
  obtenerRecepcionPorId(id: number): Promise<RecepcionSemanal | null>;
  actualizarRecepcion(id: number, recepcion: RecepcionSemanal, infoAutor: InfoAutorBitacora): Promise<void>;
  anularRecepcion(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void>;
  obtenerHistorialAnulacion(id: number): Promise<HistorialAnulacion[]>;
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
  generarDatosReporteTurnos(fechaInicio: string, fechaFin: string): Promise<DatosReporteTurnosRecepcion>;
}
