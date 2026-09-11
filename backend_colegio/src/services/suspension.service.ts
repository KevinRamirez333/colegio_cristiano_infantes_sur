import { SuspensionServiceInterface } from './interfaces/suspension.service.interface';
import { SuspensionRepository } from './repositories/suspension.repository';
import { CicloEscolarRepository } from './repositories/cicloEscolar.repository';
import { Suspension } from './repositories/domain/suspension';

export class SuspensionService implements SuspensionServiceInterface {
  constructor(
    private suspensionRepository: SuspensionRepository,
    private cicloEscolarRepository: CicloEscolarRepository,
  ) {}

  async crearSuspension(suspension: Suspension): Promise<number> {
    if (!suspension.id_alumno || !suspension.motivo || !suspension.fecha_inicio || !suspension.fecha_fin) {
      throw new Error('Faltan datos para crear la suspensión');
    }
    if (new Date(suspension.fecha_fin) < new Date(suspension.fecha_inicio)) {
      throw new Error('La fecha de fin no puede ser anterior a la fecha de inicio');
    }

    const ciclos = await this.cicloEscolarRepository.obtenerCiclos();
    const cicloActivo = ciclos.find((ciclo) => ciclo.estado === 'activo');
    if (!cicloActivo) {
      throw new Error('No hay un ciclo escolar activo para registrar la suspensión');
    }

    return await this.suspensionRepository.crearSuspension({
      ...suspension,
      id_ciclo: cicloActivo.id_ciclo as number,
    });
  }
  async obtenerSuspensiones(): Promise<Suspension[]> {
    return await this.suspensionRepository.obtenerSuspensiones();
  }
  async obtenerSuspensionPorId(id: number): Promise<Suspension | null> {
    if (!id) {
      throw new Error('El id de la suspensión es requerido');
    }
    return await this.suspensionRepository.obtenerSuspensionPorId(id);
  }
  async editarSuspension(id: number, suspension: Suspension): Promise<void> {
    if (!id || !suspension.motivo || !suspension.fecha_inicio || !suspension.fecha_fin) {
      throw new Error('Faltan datos para editar la suspensión');
    }
    if (new Date(suspension.fecha_fin) < new Date(suspension.fecha_inicio)) {
      throw new Error('La fecha de fin no puede ser anterior a la fecha de inicio');
    }
    const suspensionExistente = await this.suspensionRepository.obtenerSuspensionPorId(id);
    if (!suspensionExistente) {
      throw new Error('Suspensión no encontrada');
    }
    if (suspensionExistente.estado !== 'activa') {
      throw new Error('No se puede editar una suspensión anulada o finalizada');
    }
    await this.suspensionRepository.editarSuspension(id, suspension);
  }
  async activarSuspension(id: number): Promise<void> {
    if (!id) {
      throw new Error('El id de la suspensión es requerido');
    }
    const suspensionExistente = await this.suspensionRepository.obtenerSuspensionPorId(id);
    if (!suspensionExistente) {
      throw new Error('Suspensión no encontrada');
    }
    if (suspensionExistente.estado === 'finalizada') {
      throw new Error('No se puede reactivar una suspensión finalizada');
    }
    await this.suspensionRepository.activarSuspension(id);
  }
  async anularSuspension(id: number): Promise<void> {
    if (!id) {
      throw new Error('El id de la suspensión es requerido');
    }
    const suspensionExistente = await this.suspensionRepository.obtenerSuspensionPorId(id);
    if (!suspensionExistente) {
      throw new Error('Suspensión no encontrada');
    }
    if (suspensionExistente.estado === 'finalizada') {
      throw new Error('No se puede anular una suspensión finalizada');
    }
    await this.suspensionRepository.anularSuspension(id);
  }
}
