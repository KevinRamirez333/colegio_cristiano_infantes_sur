import { PagoMensualidad, PagoMensualidadConDetalle } from './domain/pagoMensualidad';
import { DetallePagoMensualidad } from './domain/detallePagoMensualidad';
import { ControlMensualidadFila, MesPendiente } from './domain/controlMensualidad';

export interface PagoMensualidadRepository {
  // Resuelve el monto de cada línea (cadena inscripción -> sección -> grado -> nivel
  // educativo -> monto_mensual) y valida duplicados dentro de la misma transacción.
  crearPagoConDetalle(pago: PagoMensualidad, lineas: DetallePagoMensualidad[]): Promise<number>;
  obtenerPagos(): Promise<PagoMensualidad[]>;
  obtenerPagoPorId(id: number): Promise<PagoMensualidad | null>;
  obtenerPagoConDetalle(id: number): Promise<PagoMensualidadConDetalle | null>;
  anularPago(id: number): Promise<void>;
  obtenerMesesPendientes(idInscripcion: number, idCiclo: number): Promise<MesPendiente[]>;
  obtenerControlMensualidades(
    idCiclo: number,
    mes: number,
    anio: number,
    idGrado: number | null,
    idSeccion: number | null,
  ): Promise<ControlMensualidadFila[]>;
  obtenerPagosParaReporte(
    fechaInicio: string,
    fechaFin: string,
    idCiclo: number,
  ): Promise<PagoMensualidadConDetalle[]>;
}
