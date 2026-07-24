import { CicloEscolarServiceInterface } from './interfaces/cicloEscolar.service.interface';
import { CicloEscolarRepository } from './repositories/cicloEscolar.repository';
import { CicloEscolar } from './repositories/domain/cicloEscolar';

export class CicloEscolarService implements CicloEscolarServiceInterface {
  constructor(private cicloEscolarRepository: CicloEscolarRepository) {}

  async crearCiclo(ciclo: CicloEscolar): Promise<number> {
    if (!ciclo.anio || !ciclo.fecha_inicio || !ciclo.fecha_fin) {
      throw new Error('Faltan datos para crear el ciclo escolar');
    }
    if (new Date(ciclo.fecha_fin) <= new Date(ciclo.fecha_inicio)) {
      throw new Error('La fecha de fin debe ser posterior a la fecha de inicio');
    }

    await this.cicloEscolarRepository.cerrarTodosMenos(null);

    try {
      return await this.cicloEscolarRepository.crear(ciclo);
    } catch (error: any) {
      if (error?.code === 'ER_DUP_ENTRY') {
        throw new Error('Ya existe un ciclo escolar para ese año');
      }
      throw error;
    }
  }

  async obtenerCiclos(): Promise<CicloEscolar[]> {
    return await this.cicloEscolarRepository.obtenerCiclos();
  }

  async obtenerCicloPorId(id: number): Promise<CicloEscolar | null> {
    if (!id) {
      throw new Error('El id del ciclo escolar es requerido');
    }
    return await this.cicloEscolarRepository.obtenerCicloPorId(id);
  }

  async actualizarCiclo(id: number, ciclo: CicloEscolar): Promise<void> {
    if (!id || !ciclo.anio || !ciclo.fecha_inicio || !ciclo.fecha_fin) {
      throw new Error('Faltan datos para actualizar el ciclo escolar');
    }
    if (new Date(ciclo.fecha_fin) <= new Date(ciclo.fecha_inicio)) {
      throw new Error('La fecha de fin debe ser posterior a la fecha de inicio');
    }
    const cicloExistente = await this.cicloEscolarRepository.obtenerCicloPorId(id);
    if (!cicloExistente) {
      throw new Error('Ciclo escolar no encontrado');
    }
    try {
      await this.cicloEscolarRepository.actualizarCiclo(id, ciclo);
    } catch (error: any) {
      if (error?.code === 'ER_DUP_ENTRY') {
        throw new Error('Ya existe un ciclo escolar para ese año');
      }
      throw error;
    }
  }

  async cerrarCiclo(id: number): Promise<void> {
    if (!id) {
      throw new Error('El id del ciclo escolar es requerido');
    }
    const cicloExistente = await this.cicloEscolarRepository.obtenerCicloPorId(id);
    if (!cicloExistente) {
      throw new Error('Ciclo escolar no encontrado');
    }
    await this.cicloEscolarRepository.cerrarCiclo(id);
  }

  async reabrirCiclo(id: number): Promise<void> {
    if (!id) {
      throw new Error('El id del ciclo escolar es requerido');
    }
    const cicloExistente = await this.cicloEscolarRepository.obtenerCicloPorId(id);
    if (!cicloExistente) {
      throw new Error('Ciclo escolar no encontrado');
    }
    await this.cicloEscolarRepository.cerrarTodosMenos(id);
    await this.cicloEscolarRepository.reabrirCiclo(id);
  }
}
