import { AdelantoServiceInterface } from './interfaces/adelanto.service.interface';
import { AdelantoRepository } from './repositories/adelanto.repository';
import { EmpleadoRepository } from './repositories/empleado.repository';
import { CicloEscolarRepository } from './repositories/cicloEscolar.repository';
import { Adelanto } from './repositories/domain/adelanto';

export class AdelantoService implements AdelantoServiceInterface {
  constructor(
    private adelantoRepository: AdelantoRepository,
    private empleadoRepository: EmpleadoRepository,
    private cicloEscolarRepository: CicloEscolarRepository,
  ) {}

  async crearAdelanto(adelanto: Adelanto): Promise<number> {
    if (!adelanto.id_empleado || !adelanto.monto_total || !adelanto.fecha) {
      throw new Error('Faltan datos para crear el adelanto');
    }
    const empleado = await this.empleadoRepository.obtenerEmpleadoPorId(adelanto.id_empleado);
    if (!empleado) {
      throw new Error('Empleado no encontrado');
    }

    const ciclos = await this.cicloEscolarRepository.obtenerCiclos();
    const cicloActivo = ciclos.find((ciclo) => ciclo.estado === 'activo');
    if (!cicloActivo) {
      throw new Error('No hay un ciclo escolar activo para registrar el adelanto');
    }

    await this.validarTopeSalario(
      adelanto.id_empleado,
      Number(adelanto.monto_total),
      Number(empleado.salario_base),
    );

    return await this.adelantoRepository.crear({
      id_empleado: adelanto.id_empleado,
      id_ciclo: cicloActivo.id_ciclo as number,
      fecha: adelanto.fecha,
      monto_total: adelanto.monto_total,
    });
  }

  async obtenerAdelantos(): Promise<Adelanto[]> {
    return await this.adelantoRepository.obtenerAdelantos();
  }

  async obtenerAdelantoPorId(id: number): Promise<Adelanto | null> {
    if (!id) {
      throw new Error('El id del adelanto es requerido');
    }
    return await this.adelantoRepository.obtenerAdelantoPorId(id);
  }

  async actualizarAdelanto(id: number, adelanto: Adelanto): Promise<void> {
    if (!id || !adelanto.id_empleado || !adelanto.monto_total || !adelanto.fecha) {
      throw new Error('Faltan datos para actualizar el adelanto');
    }
    const existente = await this.adelantoRepository.obtenerAdelantoPorId(id);
    if (!existente) {
      throw new Error('Adelanto no encontrado');
    }
    if (Number(existente.saldo_pendiente) !== Number(existente.monto_total)) {
      throw new Error('No se puede editar un adelanto que ya tiene abonos aplicados');
    }

    const empleado = await this.empleadoRepository.obtenerEmpleadoPorId(adelanto.id_empleado);
    if (!empleado) {
      throw new Error('Empleado no encontrado');
    }

    await this.validarTopeSalario(
      adelanto.id_empleado,
      Number(adelanto.monto_total),
      Number(empleado.salario_base),
      id,
    );

    await this.adelantoRepository.actualizar(id, {
      id_empleado: adelanto.id_empleado,
      id_ciclo: existente.id_ciclo,
      fecha: adelanto.fecha,
      monto_total: adelanto.monto_total,
    });
  }

  async anularAdelanto(id: number): Promise<void> {
    if (!id) {
      throw new Error('El id del adelanto es requerido');
    }
    const existente = await this.adelantoRepository.obtenerAdelantoPorId(id);
    if (!existente) {
      throw new Error('Adelanto no encontrado');
    }
    await this.adelantoRepository.anular(id);
  }

  private async validarTopeSalario(
    idEmpleado: number,
    montoNuevo: number,
    salarioBase: number,
    excluirId?: number,
  ): Promise<void> {
    const saldoPendienteExistente =
      await this.adelantoRepository.obtenerSaldoPendienteTotalPorEmpleado(idEmpleado, excluirId);
    const totalComprometido = saldoPendienteExistente + montoNuevo;
    if (totalComprometido > salarioBase) {
      throw new Error('El adelanto supera el salario disponible del empleado');
    }
  }
}
