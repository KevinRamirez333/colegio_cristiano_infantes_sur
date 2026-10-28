import { Planilla } from './domain/planilla';
import { DetallePlanilla } from './domain/detallePlanilla';
import { InfoAutorBitacora } from './domain/bitacora';
import { HistorialAnulacion } from './domain/historialAnulacion';

// Lo único que necesita la planilla de cada empleado activo para calcularse.
export interface EmpleadoParaPlanilla {
  id_empleado: number;
  nombre: string;
  apellido: string;
  salario_base: number | string;
}

export interface PlanillaRepository {
  // Genera la cabecera, el detalle por empleado y los descuentos a los adelantos pendientes en
  // una sola transacción, junto con su entrada en la bitácora.
  crearConDetalle(
    planilla: Planilla,
    empleados: EmpleadoParaPlanilla[],
    infoAutor: InfoAutorBitacora,
  ): Promise<number>;
  obtenerPlanillasPorCiclo(idCiclo: number): Promise<Planilla[]>;
  obtenerPlanillaPorId(id: number): Promise<Planilla | null>;
  obtenerDetallePorPlanilla(idPlanilla: number): Promise<DetallePlanilla[]>;
  anular(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void>;
  obtenerHistorialAnulacion(idPlanilla: number): Promise<HistorialAnulacion[]>;
  obtenerPlanillasParaReporte(
    meses: number[],
    idCiclo: number,
  ): Promise<(Planilla & { detalle: DetallePlanilla[] })[]>;
}
