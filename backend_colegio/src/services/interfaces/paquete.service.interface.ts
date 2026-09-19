import { Paquete } from '../repositories/domain/paquete';
import { PaqueteLibro } from '../repositories/domain/paqueteLibro';
import { DatosReporteCatalogoPaquetes } from './reportes/reportesAdministrativos/reportesPaquetes/catalogoPaquetes/datosReporteCatalogoPaquetes';

export interface PaqueteServiceInterface {
  crearPaquete(paquete: Paquete): Promise<number>;
  obtenerPaquetes(): Promise<Paquete[]>;
  obtenerPaquetePorId(id: number): Promise<Paquete | null>;
  actualizarPaquete(id: number, paquete: Paquete): Promise<void>;
  activarPaquete(id: number): Promise<void>;
  desactivarPaquete(id: number): Promise<void>;
  obtenerLibrosDePaquete(idPaquete: number): Promise<PaqueteLibro[]>;
  asignarLibroAPaquete(idPaquete: number, idLibro: number): Promise<void>;
  desactivarLibroDePaquete(idPaquete: number, idLibro: number): Promise<void>;
  generarDatosReporteCatalogoPaquetes(): Promise<DatosReporteCatalogoPaquetes>;
}
