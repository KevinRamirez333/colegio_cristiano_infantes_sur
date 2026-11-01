import {
  PlanillaServiceInterface,
  PlanillaConDetalle,
} from './interfaces/planilla.service.interface';
import { DatosReportePlanillas } from './interfaces/reportes/reportesFinancieros/reportesSalarios/salarios/datosReportePlanillas';
import { PlanillaRepository } from './repositories/planilla.repository';
import { EmpleadoRepository } from './repositories/empleado.repository';
import { CicloEscolarRepository } from './repositories/cicloEscolar.repository';
import { Planilla } from './repositories/domain/planilla';
import { InfoAutorBitacora } from './repositories/domain/bitacora';
import { HistorialAnulacion } from './repositories/domain/historialAnulacion';
import { validarMotivo } from '../common/utils/validarMotivo';
import { ErrorNoEncontrado } from '../common/errores/errorNoEncontrado';

export class PlanillaService implements PlanillaServiceInterface {
  constructor(
    private planillaRepository: PlanillaRepository,
    private empleadoRepository: EmpleadoRepository,
    private cicloEscolarRepository: CicloEscolarRepository,
  ) {}

  private async obtenerCicloActivo() {
    const ciclos = await this.cicloEscolarRepository.obtenerCiclos();
    const cicloActivo = ciclos.find((ciclo) => ciclo.estado === 'activo');
    if (!cicloActivo) {
      throw new Error('No hay un ciclo escolar activo');
    }
    return cicloActivo;
  }

  async crearPlanilla(planilla: Planilla, infoAutor: InfoAutorBitacora): Promise<number> {
    if (!planilla.id_ciclo || !planilla.mes || !planilla.fecha_pago) {
      throw new Error('Faltan datos para generar la planilla');
    }
    if (!Number.isInteger(Number(planilla.mes)) || Number(planilla.mes) < 1 || Number(planilla.mes) > 12) {
      throw new Error('El mes de la planilla no es válido');
    }

    const empleados = await this.empleadoRepository.obtenerEmpleados();
    const empleadosActivos = empleados
      .filter((empleado) => empleado.estado === 'activo')
      .map((empleado) => ({
        id_empleado: empleado.id_empleado as number,
        nombre: empleado.nombre,
        apellido: empleado.apellido,
        salario_base: empleado.salario_base,
      }));

    return await this.planillaRepository.crearConDetalle(planilla, empleadosActivos, infoAutor);
  }

  async obtenerPlanillas(): Promise<Planilla[]> {
    const cicloActivo = await this.obtenerCicloActivo();
    return await this.planillaRepository.obtenerPlanillasPorCiclo(cicloActivo.id_ciclo as number);
  }

  async obtenerPlanillaConDetalle(id: number): Promise<PlanillaConDetalle | null> {
    if (!id) {
      throw new Error('El id de la planilla es requerido');
    }
    const planilla = await this.planillaRepository.obtenerPlanillaPorId(id);
    if (!planilla) {
      return null;
    }
    const detalle = await this.planillaRepository.obtenerDetallePorPlanilla(id);
    return { ...planilla, detalle };
  }

  // Anular es definitivo: una planilla anulada no se vuelve a activar. El repositorio rechaza
  // la anulación si otro usuario ya la anuló.
  async anularPlanilla(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void> {
    if (!id) {
      throw new Error('El id de la planilla es requerido');
    }
    const motivoValidado = validarMotivo(motivo, 'Debes indicar el motivo de la anulación');
    await this.planillaRepository.anular(id, infoAutor, motivoValidado);
  }

  async obtenerHistorialAnulacion(id: number): Promise<HistorialAnulacion[]> {
    if (!id) {
      throw new Error('El id de la planilla es requerido');
    }
    const existente = await this.planillaRepository.obtenerPlanillaPorId(id);
    if (!existente) {
      throw new ErrorNoEncontrado('Planilla no encontrada');
    }
    return await this.planillaRepository.obtenerHistorialAnulacion(id);
  }

  async generarDatosReporte(meses: number[], idCiclo: number): Promise<DatosReportePlanillas> {
    if (!Array.isArray(meses) || meses.length === 0) {
      throw new Error('Debe seleccionar al menos un mes');
    }
    if (meses.some((mes) => !Number.isInteger(mes) || mes < 1 || mes > 12)) {
      throw new Error('Los meses seleccionados no son válidos');
    }
    if (!idCiclo) {
      throw new Error('El ciclo escolar es requerido');
    }

    const ciclo = await this.cicloEscolarRepository.obtenerCicloPorId(idCiclo);
    if (!ciclo) {
      throw new ErrorNoEncontrado('Ciclo escolar no encontrado');
    }

    const planillas = await this.planillaRepository.obtenerPlanillasParaReporte(meses, idCiclo);

    const totalGeneral = planillas.reduce(
      (acumuladoPlanillas, planilla) =>
        acumuladoPlanillas +
        planilla.detalle.reduce(
          (acumuladoDetalle, linea) => acumuladoDetalle + Number(linea.salario_liquido ?? 0),
          0,
        ),
      0,
    );

    return {
      planillas,
      cantidadPlanillas: planillas.length,
      totalGeneral,
      ciclo,
    };
  }
}
