import { AdelantoServiceInterface } from './interfaces/adelanto.service.interface';
import { DatosReporteAdelantos } from './interfaces/reportes/reportesFinancieros/reportesAdelantos/adelantos/datosReporteAdelantos';
import { AdelantoRepository } from './repositories/adelanto.repository';
import { InfoAutorBitacora } from './repositories/domain/bitacora';
import { EmpleadoRepository } from './repositories/empleado.repository';
import { CicloEscolarRepository } from './repositories/cicloEscolar.repository';
import { Adelanto } from './repositories/domain/adelanto';
import { HistorialAnulacion } from './repositories/domain/historialAnulacion';
import { DatosEditablesAdelanto } from './repositories/adelanto.repository';
import { fechaHoy } from '../common/utils/fechaHoy';
import { validarMotivo } from '../common/utils/validarMotivo';
import { validarFechaConAtraso } from '../common/utils/validarFechaConAtraso';
import { ErrorConflicto } from '../common/errores/errorConflicto';
import { ErrorNoEncontrado } from '../common/errores/errorNoEncontrado';

export class AdelantoService implements AdelantoServiceInterface {
  constructor(
    private adelantoRepository: AdelantoRepository,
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

  async crearAdelanto(adelanto: Adelanto, infoAutor: InfoAutorBitacora, motivoBitacora?: string): Promise<number> {
    if (!adelanto.id_empleado || !adelanto.monto_total || !adelanto.motivo?.trim()) {
      throw new Error('Faltan datos para crear el adelanto');
    }
    const fecha = adelanto.fecha || fechaHoy();
    const motivoDeLaFecha = validarFechaConAtraso(fecha, motivoBitacora, 'adelanto');
    const empleado = await this.empleadoRepository.obtenerEmpleadoPorId(adelanto.id_empleado);
    if (!empleado) {
      throw new ErrorNoEncontrado('Empleado no encontrado');
    }

    const cicloActivo = await this.obtenerCicloActivo();

    await this.validarTopeSalario(
      adelanto.id_empleado,
      Number(adelanto.monto_total),
      Number(empleado.salario_base),
    );

    return await this.adelantoRepository.crear(
      {
        id_empleado: adelanto.id_empleado,
        id_ciclo: cicloActivo.id_ciclo as number,
        fecha,
        monto_total: adelanto.monto_total,
        motivo: adelanto.motivo.trim(),
      },
      infoAutor,
      motivoDeLaFecha,
    );
  }

  async obtenerAdelantos(): Promise<Adelanto[]> {
    const cicloActivo = await this.obtenerCicloActivo();
    return await this.adelantoRepository.obtenerAdelantosPorCiclo(cicloActivo.id_ciclo as number);
  }

  async obtenerAdelantoPorId(id: number): Promise<Adelanto | null> {
    if (!id) {
      throw new Error('El id del adelanto es requerido');
    }
    return await this.adelantoRepository.obtenerAdelantoPorId(id);
  }

  // Solo se editan el monto y la razón del adelanto; el empleado y la fecha no cambian. Todo
  // cambio exige el motivo (queda en la bitácora junto con los valores anterior y nuevo).
  async actualizarAdelanto(
    id: number,
    datos: DatosEditablesAdelanto,
    infoAutor: InfoAutorBitacora,
    motivoBitacora: string,
  ): Promise<void> {
    if (!id || !datos.monto_total || !datos.motivo?.trim()) {
      throw new Error('Faltan datos para actualizar el adelanto');
    }
    const motivoLimpio = validarMotivo(motivoBitacora, 'Debes indicar el motivo del cambio del adelanto');
    const existente = await this.adelantoRepository.obtenerAdelantoPorId(id);
    if (!existente) {
      throw new ErrorNoEncontrado('Adelanto no encontrado');
    }
    if (existente.estado === 'anulado') {
      throw new ErrorConflicto('No se puede editar un adelanto anulado');
    }
    if (Number(existente.saldo_pendiente) !== Number(existente.monto_total)) {
      throw new ErrorConflicto('No se puede editar un adelanto que ya tiene abonos aplicados');
    }

    const empleado = await this.empleadoRepository.obtenerEmpleadoPorId(existente.id_empleado);
    if (!empleado) {
      throw new ErrorNoEncontrado('Empleado no encontrado');
    }

    await this.validarTopeSalario(
      existente.id_empleado,
      Number(datos.monto_total),
      Number(empleado.salario_base),
      id,
    );

    await this.adelantoRepository.actualizar(
      id,
      { monto_total: datos.monto_total, motivo: datos.motivo.trim() },
      infoAutor,
      motivoLimpio,
    );
  }

  async anularAdelanto(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void> {
    if (!id) {
      throw new Error('El id del adelanto es requerido');
    }
    if (!motivo?.trim()) {
      throw new Error('Debes indicar el motivo de la anulación');
    }
    const existente = await this.adelantoRepository.obtenerAdelantoPorId(id);
    if (!existente) {
      throw new ErrorNoEncontrado('Adelanto no encontrado');
    }
    if (existente.estado === 'anulado') {
      throw new ErrorConflicto('Este adelanto ya está anulado');
    }
    await this.adelantoRepository.anular(id, infoAutor, motivo.trim());
  }

  async obtenerHistorialAnulacion(id: number): Promise<HistorialAnulacion[]> {
    if (!id) {
      throw new Error('El id del adelanto es requerido');
    }
    const existente = await this.adelantoRepository.obtenerAdelantoPorId(id);
    if (!existente) {
      throw new ErrorNoEncontrado('Adelanto no encontrado');
    }
    return await this.adelantoRepository.obtenerHistorialAnulacion(id);
  }

  async generarDatosReporte(
    fechaInicio: string,
    fechaFin: string,
    idCiclo: number,
  ): Promise<DatosReporteAdelantos> {
    if (!fechaInicio) {
      throw new Error('La fecha de inicio es requerida');
    }
    if (!fechaFin) {
      throw new Error('La fecha de fin es requerida');
    }
    if (fechaInicio > fechaFin) {
      throw new Error('La fecha de inicio no puede ser mayor a la fecha de fin');
    }
    if (!idCiclo) {
      throw new Error('El ciclo escolar es requerido');
    }

    const ciclo = await this.cicloEscolarRepository.obtenerCicloPorId(idCiclo);
    if (!ciclo) {
      throw new ErrorNoEncontrado('Ciclo escolar no encontrado');
    }

    const adelantos = await this.adelantoRepository.obtenerAdelantosParaReporte(
      fechaInicio,
      fechaFin,
      idCiclo,
    );

    const totalGeneral = adelantos.reduce(
      (acumulado, adelanto) => acumulado + Number(adelanto.monto_total ?? 0),
      0,
    );

    return {
      adelantos,
      cantidadAdelantos: adelantos.length,
      totalGeneral,
      ciclo,
    };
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
