import { PagoActividad, PagoActividadConDetalle } from './domain/pagoActividad';
import { DetallePagoActividad } from './domain/detallePagoActividad';
import { InfoAutorBitacora } from './domain/bitacora';
import { HistorialAnulacion } from './domain/historialAnulacion';

export interface PagoActividadRepository {
  crearPagoConDetalle(
    pago: PagoActividad,
    lineas: DetallePagoActividad[],
    infoAutor: InfoAutorBitacora,
    motivoBitacora: string | null,
  ): Promise<number>;
  obtenerPagosPorCiclo(idCiclo: number): Promise<PagoActividad[]>;
  obtenerPagoPorId(id: number): Promise<PagoActividad | null>;
  obtenerPagoConDetalle(id: number): Promise<PagoActividadConDetalle | null>;
  anularPago(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void>;
  obtenerHistorialAnulacion(idPago: number): Promise<HistorialAnulacion[]>;
  existePagoActivoParaAlumnoYActividad(idAlumno: string, idActividad: number): Promise<boolean>;
  obtenerPagosParaReporte(
    fechaInicio: string,
    fechaFin: string,
    idCiclo: number,
  ): Promise<PagoActividadConDetalle[]>;
}
