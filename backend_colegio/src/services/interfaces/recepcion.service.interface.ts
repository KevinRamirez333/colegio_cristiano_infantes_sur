import { RecepcionSemanal } from '../repositories/domain/recepcionSemanal';
import { DetalleRecepcion } from '../repositories/domain/detalleRecepcion';
import { DatosReporteTurnosRecepcion } from './reportes/reportesAdministrativos/reportesRecepcion/turnosRecepcion/datosReporteTurnosRecepcion';

export interface RecepcionServiceInterface {
  crearRecepcion(recepcion: RecepcionSemanal): Promise<number>;
  obtenerRecepciones(): Promise<RecepcionSemanal[]>;
  obtenerRecepcionPorId(id: number): Promise<RecepcionSemanal | null>;
  actualizarRecepcion(id: number, recepcion: RecepcionSemanal): Promise<void>;
  activarRecepcion(id: number): Promise<void>;
  anularRecepcion(id: number): Promise<void>;
  obtenerCatedraticosDeRecepcion(idRecepcion: number): Promise<DetalleRecepcion[]>;
  asignarCatedraticoARecepcion(idRecepcion: number, idEmpleado: number, turno: string): Promise<void>;
  desvincularCatedraticoDeRecepcion(idRecepcion: number, idEmpleado: number): Promise<void>;
  generarDatosReporteTurnos(fechaInicio: string, fechaFin: string): Promise<DatosReporteTurnosRecepcion>;
}
