import { PagoActividad, PagoActividadConDetalle } from './domain/pagoActividad';
import { DetallePagoActividad } from './domain/detallePagoActividad';

export interface PagoActividadRepository {
  crearPagoConDetalle(pago: PagoActividad, lineas: DetallePagoActividad[]): Promise<number>;
  obtenerPagosPorCiclo(idCiclo: number): Promise<PagoActividad[]>;
  obtenerPagoPorId(id: number): Promise<PagoActividad | null>;
  obtenerPagoConDetalle(id: number): Promise<PagoActividadConDetalle | null>;
  anularPago(id: number): Promise<void>;
  existePagoActivoParaAlumnoYActividad(idAlumno: string, idActividad: number): Promise<boolean>;
  obtenerPagosParaReporte(
    fechaInicio: string,
    fechaFin: string,
    idCiclo: number,
  ): Promise<PagoActividadConDetalle[]>;
}
