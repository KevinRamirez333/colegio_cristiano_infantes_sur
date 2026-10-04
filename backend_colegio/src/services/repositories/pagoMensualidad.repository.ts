import { PagoMensualidad, PagoMensualidadConDetalle } from './domain/pagoMensualidad';
import { DetallePagoMensualidad } from './domain/detallePagoMensualidad';
import { ControlMensualidadFila, MesPendiente, PagoMensualidadDeMes } from './domain/controlMensualidad';

export interface PagoMensualidadRepository {
  // Resuelve el monto de cada línea (cadena inscripción -> sección -> grado -> nivel
  // educativo -> monto_mensual) y valida duplicados dentro de la misma transacción.
  crearPagoConDetalle(pago: PagoMensualidad, lineas: DetallePagoMensualidad[]): Promise<number>;
  // Usado por el service para validar, antes de crear el pago, que el número
  // de comprobante no se haya usado ya en el mismo ciclo escolar.
  existeComprobanteEnCiclo(numeroComprobante: string, idCiclo: number): Promise<boolean>;
  obtenerPagosPorCiclo(idCiclo: number): Promise<PagoMensualidad[]>;
  obtenerPagoPorId(id: number): Promise<PagoMensualidad | null>;
  obtenerPagoConDetalle(id: number): Promise<PagoMensualidadConDetalle | null>;
  anularPago(id: number): Promise<void>;
  obtenerMesesPendientes(idInscripcion: number, idCiclo: number): Promise<MesPendiente[]>;
  obtenerControlMensualidades(
    idCiclo: number,
    mes: number,
    anio: number,
    idGrado: number | null,
    idGradoSeccion: number | null,
  ): Promise<ControlMensualidadFila[]>;
  obtenerPagosParaReporte(
    fechaInicio: string,
    fechaFin: string,
    idCiclo: number,
  ): Promise<PagoMensualidadConDetalle[]>;
  // Meses ya pagados de UNA inscripción dentro de un ciclo, insumo del reporte de
  // solvencia (ver PagoMensualidadService.generarDatosReporteSolvencia).
  obtenerPagosPorInscripcionYCiclo(idInscripcion: number, idCiclo: number): Promise<PagoMensualidadDeMes[]>;
}
