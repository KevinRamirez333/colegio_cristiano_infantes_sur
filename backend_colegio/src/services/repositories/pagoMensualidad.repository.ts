import {
  FiltrosPagosMensualidad,
  PagoMensualidad,
  PagoMensualidadConDetalle,
  TotalesPorEstado,
} from './domain/pagoMensualidad';
import { DetallePagoMensualidad } from './domain/detallePagoMensualidad';
import { ControlMensualidadFila, MesPendiente, PagoMensualidadDeMes } from './domain/controlMensualidad';
import { HistorialAnulacion } from './domain/historialAnulacion';
import { InfoAutorBitacora } from './domain/bitacora';

export interface PagoMensualidadRepository {
  // Resuelve el monto de cada línea (cadena inscripción -> sección -> grado -> nivel
  // educativo -> monto_mensual) y valida duplicados dentro de la misma transacción.
  crearPagoConDetalle(
    pago: PagoMensualidad,
    lineas: DetallePagoMensualidad[],
    infoAutor: InfoAutorBitacora,
    motivoBitacora: string | null,
  ): Promise<number>;
  // Usado por el service para validar, antes de crear el pago, que el número
  // de comprobante no se haya usado ya en el mismo ciclo escolar.
  existeComprobanteEnCiclo(numeroComprobante: string, idCiclo: number): Promise<boolean>;
  // Listado paginado en el servidor (mismo patrón que la bitácora). Los tres métodos comparten
  // los filtros; el conteo por estado ignora el filtro de estado para alimentar las tarjetas.
  obtenerPagosPaginados(idCiclo: number, filtros: FiltrosPagosMensualidad): Promise<PagoMensualidad[]>;
  contarPagos(idCiclo: number, filtros: FiltrosPagosMensualidad): Promise<number>;
  contarPagosPorEstado(idCiclo: number, filtros: FiltrosPagosMensualidad): Promise<TotalesPorEstado>;
  // Meses (mes + año) que cubre un ciclo según sus fechas, para el filtro por mes del listado.
  obtenerMesesDelCiclo(idCiclo: number): Promise<MesPendiente[]>;
  obtenerPagoPorId(id: number): Promise<PagoMensualidad | null>;
  obtenerPagoConDetalle(id: number): Promise<PagoMensualidadConDetalle | null>;
  // Deja el pago anulado, libera los meses de su detalle (para poder cobrarlos de nuevo) y
  // guarda el motivo en la bitácora; la fecha de anulación la sella el servidor (NOW()).
  anularPago(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void>;
  obtenerHistorialAnulacion(idPagoMensualidad: number): Promise<HistorialAnulacion[]>;
  obtenerMesesPendientes(idInscripcion: number, idCiclo: number): Promise<MesPendiente[]>;
  obtenerControlMensualidades(
    idCiclo: number,
    mes: number,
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
