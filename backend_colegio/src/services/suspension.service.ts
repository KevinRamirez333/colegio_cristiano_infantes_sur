import { SuspensionServiceInterface } from './interfaces/suspension.service.interface';
import { SuspensionRepository } from './repositories/suspension.repository';
import { CicloEscolarRepository } from './repositories/cicloEscolar.repository';
import { Suspension } from './repositories/domain/suspension';
import { InfoAutorBitacora } from './repositories/domain/bitacora';
import { HistorialAnulacion } from './repositories/domain/historialAnulacion';
import { validarMotivo } from '../common/utils/validarMotivo';
import { ErrorConflicto } from '../common/errores/errorConflicto';
import { ErrorNoEncontrado } from '../common/errores/errorNoEncontrado';
import {
  DatosReporteSuspensiones,
  ResumenSuspensionesReporte,
} from './interfaces/reportes/reportesAcademicos/reportesSuspensiones/suspensionesPeriodo/datosReporteSuspensiones';

export class SuspensionService implements SuspensionServiceInterface {
  constructor(
    private suspensionRepository: SuspensionRepository,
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

  async crearSuspension(suspension: Suspension, infoAutor: InfoAutorBitacora): Promise<number> {
    if (!suspension.id_alumno || !suspension.motivo || !suspension.fecha_inicio || !suspension.fecha_fin) {
      throw new Error('Faltan datos para crear la suspensión');
    }
    if (new Date(suspension.fecha_fin) < new Date(suspension.fecha_inicio)) {
      throw new Error('La fecha de fin no puede ser anterior a la fecha de inicio');
    }

    const cicloActivo = await this.obtenerCicloActivo();

    return await this.suspensionRepository.crearSuspension(
      {
        ...suspension,
        id_ciclo: cicloActivo.id_ciclo as number,
      },
      infoAutor,
    );
  }
  async obtenerSuspensiones(): Promise<Suspension[]> {
    const cicloActivo = await this.obtenerCicloActivo();
    return await this.suspensionRepository.obtenerSuspensionesPorCiclo(cicloActivo.id_ciclo as number);
  }
  async obtenerSuspensionPorId(id: number): Promise<Suspension | null> {
    if (!id) {
      throw new Error('El id de la suspensión es requerido');
    }
    return await this.suspensionRepository.obtenerSuspensionPorId(id);
  }
  async editarSuspension(id: number, suspension: Suspension, infoAutor: InfoAutorBitacora): Promise<void> {
    if (!id || !suspension.motivo || !suspension.fecha_inicio || !suspension.fecha_fin) {
      throw new Error('Faltan datos para editar la suspensión');
    }
    if (new Date(suspension.fecha_fin) < new Date(suspension.fecha_inicio)) {
      throw new Error('La fecha de fin no puede ser anterior a la fecha de inicio');
    }
    const suspensionExistente = await this.suspensionRepository.obtenerSuspensionPorId(id);
    if (!suspensionExistente) {
      throw new ErrorNoEncontrado('Suspensión no encontrada');
    }
    if (suspensionExistente.estado !== 'activa') {
      throw new ErrorConflicto('No se puede editar una suspensión anulada o finalizada');
    }
    await this.suspensionRepository.editarSuspension(id, suspension, infoAutor);
  }
  async anularSuspension(id: number, infoAutor: InfoAutorBitacora, motivoAnulacion: string): Promise<void> {
    if (!id) {
      throw new Error('El id de la suspensión es requerido');
    }
    const motivoLimpio = validarMotivo(motivoAnulacion, 'Debes indicar el motivo para anular la suspensión');
    const suspensionExistente = await this.suspensionRepository.obtenerSuspensionPorId(id);
    if (!suspensionExistente) {
      throw new ErrorNoEncontrado('Suspensión no encontrada');
    }
    if (suspensionExistente.estado === 'finalizada') {
      throw new ErrorConflicto('No se puede anular una suspensión finalizada');
    }
    if (suspensionExistente.estado === 'anulada') {
      throw new ErrorConflicto('La suspensión ya está anulada');
    }
    await this.suspensionRepository.anularSuspension(id, infoAutor, motivoLimpio);
  }
  async obtenerHistorialAnulacion(id: number): Promise<HistorialAnulacion[]> {
    if (!id) {
      throw new Error('El id de la suspensión es requerido');
    }
    const suspensionExistente = await this.suspensionRepository.obtenerSuspensionPorId(id);
    if (!suspensionExistente) {
      throw new ErrorNoEncontrado('Suspensión no encontrada');
    }
    return await this.suspensionRepository.obtenerHistorialAnulacion(id);
  }

  async generarDatosReporte(fechaInicio: string, fechaFin: string): Promise<DatosReporteSuspensiones> {
    if (!fechaInicio || !fechaFin) {
      throw new Error('Debes indicar el rango de fechas');
    }
    if (fechaInicio > fechaFin) {
      throw new Error('La fecha desde no puede ser mayor a la fecha hasta');
    }

    const filas = await this.suspensionRepository.obtenerSuspensionesParaReporte(fechaInicio, fechaFin);

    const resumen: ResumenSuspensionesReporte = {
      totalRegistros: filas.length,
      activas: filas.filter((fila) => fila.estado === 'activa').length,
      finalizadas: filas.filter((fila) => fila.estado === 'finalizada').length,
      anuladas: filas.filter((fila) => fila.estado === 'anulada').length,
    };

    return {
      resumen,
      filas: filas.map((fila) => ({
        alumno: fila.alumno,
        motivo: fila.motivo,
        fechaInicio: fila.fecha_inicio,
        fechaFin: fila.fecha_fin,
        estado: fila.estado,
      })),
    };
  }
}
