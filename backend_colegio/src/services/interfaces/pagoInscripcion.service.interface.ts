import { PagoInscripcion, PagoInscripcionConDetalle } from '../repositories/domain/pagoInscripcion';

export interface LineaPagoInscripcion {
  id_alumno: string;
  id_grado: number;
}

export interface PagoInscripcionServiceInterface {
  crearPago(idEncargado: number, idCiclo: number, fecha: string, detalle: LineaPagoInscripcion[]): Promise<number>;
  obtenerPagos(): Promise<PagoInscripcion[]>;
  obtenerPagoConDetalle(id: number): Promise<PagoInscripcionConDetalle | null>;
  anularPago(id: number): Promise<void>;
}
