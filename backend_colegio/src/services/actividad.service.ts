import { ActividadServiceInterface } from './interfaces/actividad.service.interface';
import { ActividadRepository } from './repositories/actividad.repository';
import { CicloEscolarRepository } from './repositories/cicloEscolar.repository';
import { Actividad } from './repositories/domain/actividad';

export class ActividadService implements ActividadServiceInterface {
  constructor(
    private actividadRepository: ActividadRepository,
    private cicloEscolarRepository: CicloEscolarRepository,
  ) {}

  async crearActividad(actividad: Actividad): Promise<number> {
    if (!actividad.nombre || !actividad.tipo || !actividad.monto || !actividad.fecha_actividad) {
      throw new Error('Faltan datos para crear la actividad');
    }

    const ciclos = await this.cicloEscolarRepository.obtenerCiclos();
    const cicloActivo = ciclos.find((ciclo) => ciclo.estado === 'activo');
    if (!cicloActivo) {
      throw new Error('No hay un ciclo escolar activo para registrar la actividad');
    }

    return await this.actividadRepository.crearActividad({
      ...actividad,
      id_ciclo: cicloActivo.id_ciclo as number,
    });
  }
  async obtenerActividades(): Promise<Actividad[]> {
    return await this.actividadRepository.obtenerActividades();
  }
  async obtenerActividadPorId(id: number): Promise<Actividad | null> {
    if (!id) {
      throw new Error('El id de la actividad es requerido');
    }
    return await this.actividadRepository.obtenerActividadPorId(id);
  }
  async actualizarActividad(id: number, actividad: Actividad): Promise<void> {
    if (!id || !actividad.nombre || !actividad.tipo || !actividad.monto || !actividad.fecha_actividad) {
      throw new Error('Faltan datos para actualizar la actividad');
    }
    const actividadExistente = await this.actividadRepository.obtenerActividadPorId(id);
    if (!actividadExistente) {
      throw new Error('Actividad no encontrada');
    }
    await this.actividadRepository.actualizarActividad(id, actividad);
  }
  async activarActividad(id: number): Promise<void> {
    if (!id) {
      throw new Error('El id de la actividad es requerido');
    }
    const actividadExistente = await this.actividadRepository.obtenerActividadPorId(id);
    if (!actividadExistente) {
      throw new Error('Actividad no encontrada');
    }
    await this.actividadRepository.activarActividad(id);
  }
  async anularActividad(id: number): Promise<void> {
    if (!id) {
      throw new Error('El id de la actividad es requerido');
    }
    const actividadExistente = await this.actividadRepository.obtenerActividadPorId(id);
    if (!actividadExistente) {
      throw new Error('Actividad no encontrada');
    }
    await this.actividadRepository.anularActividad(id);
  }
}
