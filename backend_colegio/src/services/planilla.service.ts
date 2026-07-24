import {
  PlanillaServiceInterface,
  PlanillaConDetalle,
} from './interfaces/planilla.service.interface';
import { PlanillaRepository } from './repositories/planilla.repository';
import { EmpleadoRepository } from './repositories/empleado.repository';
import { AdelantoRepository } from './repositories/adelanto.repository';
import { Planilla } from './repositories/domain/planilla';

export class PlanillaService implements PlanillaServiceInterface {
  constructor(
    private planillaRepository: PlanillaRepository,
    private empleadoRepository: EmpleadoRepository,
    private adelantoRepository: AdelantoRepository,
  ) {}

  async crearPlanilla(planilla: Planilla): Promise<number> {
    if (!planilla.id_ciclo || !planilla.mes || !planilla.anio || !planilla.fecha_pago) {
      throw new Error('Faltan datos para generar la planilla');
    }

    let idPlanilla: number;
    try {
      idPlanilla = await this.planillaRepository.crear(planilla);
    } catch (error: any) {
      if (error?.code === 'ER_DUP_ENTRY') {
        throw new Error('Ya existe una planilla para ese mes y ciclo');
      }
      throw error;
    }

    const empleados = await this.empleadoRepository.obtenerEmpleados();
    const empleadosActivos = empleados.filter((empleado) => empleado.estado === 'activo');

    for (const empleado of empleadosActivos) {
      const idEmpleado = empleado.id_empleado as number;
      const salarioBase = Number(empleado.salario_base);
      const pendientes = await this.adelantoRepository.obtenerPendientesPorEmpleado(idEmpleado);

      let salarioDisponible = salarioBase;
      let totalDescontado = 0;
      for (const adelanto of pendientes) {
        if (salarioDisponible <= 0) {
          break;
        }
        const saldoPendiente = Number(adelanto.saldo_pendiente);
        const montoADescontar = Math.min(saldoPendiente, salarioDisponible);
        const nuevoSaldo = saldoPendiente - montoADescontar;
        const nuevoEstado = nuevoSaldo <= 0 ? 'descontado' : 'pendiente';
        await this.adelantoRepository.actualizarSaldo(
          adelanto.id_adelanto as number,
          nuevoSaldo,
          nuevoEstado,
        );
        totalDescontado += montoADescontar;
        salarioDisponible -= montoADescontar;
      }

      await this.planillaRepository.crearDetalle({
        id_planilla: idPlanilla,
        id_empleado: idEmpleado,
        salario_base: empleado.salario_base,
        adelantos: totalDescontado,
        salario_liquido: salarioBase - totalDescontado,
      });
    }

    return idPlanilla;
  }

  async obtenerPlanillas(): Promise<Planilla[]> {
    return await this.planillaRepository.obtenerPlanillas();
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

  async activarPlanilla(id: number): Promise<void> {
    if (!id) {
      throw new Error('El id de la planilla es requerido');
    }
    const planillaExistente = await this.planillaRepository.obtenerPlanillaPorId(id);
    if (!planillaExistente) {
      throw new Error('Planilla no encontrada');
    }
    await this.planillaRepository.activarPlanilla(id);
  }

  async desactivarPlanilla(id: number): Promise<void> {
    if (!id) {
      throw new Error('El id de la planilla es requerido');
    }
    const planillaExistente = await this.planillaRepository.obtenerPlanillaPorId(id);
    if (!planillaExistente) {
      throw new Error('Planilla no encontrada');
    }
    await this.planillaRepository.desactivarPlanilla(id);
  }
}
