import { Paquete } from '../repositories/domain/paquete';
import { PaqueteLibro } from '../repositories/domain/paqueteLibro';
import { InfoAutorBitacora } from '../repositories/domain/bitacora';
import { DatosReporteCatalogoPaquetes } from './reportes/reportesAdministrativos/reportesPaquetes/catalogoPaquetes/datosReporteCatalogoPaquetes';

export interface PaqueteServiceInterface {
  crearPaquete(paquete: Paquete, infoAutor: InfoAutorBitacora): Promise<number>;
  obtenerPaquetes(): Promise<Paquete[]>;
  obtenerPaquetePorId(id: number): Promise<Paquete | null>;
  actualizarPaquete(id: number, paquete: Paquete, infoAutor: InfoAutorBitacora): Promise<void>;
  activarPaquete(id: number, infoAutor: InfoAutorBitacora): Promise<void>;
  desactivarPaquete(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void>;
  obtenerLibrosDePaquete(idPaquete: number): Promise<PaqueteLibro[]>;
  asignarLibroAPaquete(idPaquete: number, idLibro: number, infoAutor: InfoAutorBitacora): Promise<void>;
  desactivarLibroDePaquete(idPaquete: number, idLibro: number, infoAutor: InfoAutorBitacora): Promise<void>;
  generarDatosReporteCatalogoPaquetes(): Promise<DatosReporteCatalogoPaquetes>;
}
