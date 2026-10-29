import { Paquete } from './domain/paquete';
import { PaqueteLibro } from './domain/paqueteLibro';
import { InfoAutorBitacora } from './domain/bitacora';
import { FilaContenidoPaquete } from '../interfaces/reportes/reportesAdministrativos/reportesPaquetes/catalogoPaquetes/datosReporteCatalogoPaquetes';

export interface PaqueteRepository {
  crearPaquete(paquete: Paquete, infoAutor: InfoAutorBitacora): Promise<number>;
  obtenerPaquetes(): Promise<Paquete[]>;
  obtenerPaquetePorId(id: number): Promise<Paquete | null>;
  obtenerPaquetePorNombreYGrado(nombre: string, id_grado: number): Promise<Paquete | null>;
  actualizarPaquete(id: number, paquete: Paquete, infoAutor: InfoAutorBitacora): Promise<void>;
  activarPaquete(id: number, infoAutor: InfoAutorBitacora): Promise<void>;
  desactivarPaquete(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void>;
  obtenerLibrosDePaquete(idPaquete: number): Promise<PaqueteLibro[]>;
  asignarLibroAPaquete(idPaquete: number, idLibro: number, infoAutor: InfoAutorBitacora): Promise<void>;
  desactivarLibroDePaquete(idPaquete: number, idLibro: number, infoAutor: InfoAutorBitacora): Promise<void>;
  obtenerContenidoParaReporte(): Promise<FilaContenidoPaquete[]>;
}
