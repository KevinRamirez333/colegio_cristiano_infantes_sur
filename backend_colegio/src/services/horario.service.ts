import { HorarioServiceInterface } from './interfaces/horario.service.interface';
import { HorarioRepository } from './repositories/horario.repository';
import { AsignacionDocenteRepository } from './repositories/asignacionDocente.repository';
import { CicloEscolarRepository } from './repositories/cicloEscolar.repository';
import { Horario } from './repositories/domain/horario';

export class HorarioService implements HorarioServiceInterface {
  constructor(
    private horarioRepository: HorarioRepository,
    private asignacionDocenteRepository: AsignacionDocenteRepository,
    private cicloEscolarRepository: CicloEscolarRepository,
  ) {}

  private validarRangoHoras(horaInicio: string, horaFin: string): void {
    if (!horaInicio || !horaFin || horaFin <= horaInicio) {
      throw new Error('La hora de fin debe ser posterior a la hora de inicio');
    }
  }

  private async verificarSinChoque(
    idEmpleado: number,
    dia: string,
    horaInicio: string,
    horaFin: string,
    idCiclo: number,
    idHorarioExcluir?: number,
  ): Promise<void> {
    const choque = await this.horarioRepository.existeChoqueHorario(
      idEmpleado,
      dia,
      horaInicio,
      horaFin,
      idCiclo,
      idHorarioExcluir,
    );
    if (choque) {
      throw new Error(
        `Este catedrático ya tiene una clase asignada el ${choque.dia} de ${choque.hora_inicio} a ${choque.hora_fin} (${choque.materia}).`,
      );
    }
  }

  async crearHorario(horario: Horario): Promise<number> {
    if (!horario.id_asignacion || !horario.dia || !horario.hora_inicio || !horario.hora_fin) {
      throw new Error('Faltan datos para crear el horario');
    }
    this.validarRangoHoras(horario.hora_inicio, horario.hora_fin);
    const asignacion = await this.asignacionDocenteRepository.obtenerAsignacionPorId(
      horario.id_asignacion,
    );
    if (!asignacion) {
      throw new Error('Asignación no encontrada');
    }
    await this.verificarSinChoque(
      asignacion.id_empleado,
      horario.dia,
      horario.hora_inicio,
      horario.hora_fin,
      asignacion.id_ciclo as number,
    );
    return await this.horarioRepository.crearHorario(horario);
  }

  async obtenerHorarios(): Promise<Horario[]> {
    const ciclos = await this.cicloEscolarRepository.obtenerCiclos();
    const cicloActivo = ciclos.find((ciclo) => ciclo.estado === 'activo');
    if (!cicloActivo) {
      throw new Error('No hay un ciclo escolar activo');
    }
    return await this.horarioRepository.obtenerHorariosPorCiclo(cicloActivo.id_ciclo as number);
  }

  async editarHorario(id: number, horario: Horario): Promise<void> {
    if (!id || !horario.dia || !horario.hora_inicio || !horario.hora_fin) {
      throw new Error('Faltan datos para editar el horario');
    }
    this.validarRangoHoras(horario.hora_inicio, horario.hora_fin);
    const horarioExistente = await this.horarioRepository.obtenerHorarioPorId(id);
    if (!horarioExistente) {
      throw new Error('Horario no encontrado');
    }
    const asignacion = await this.asignacionDocenteRepository.obtenerAsignacionPorId(
      horarioExistente.id_asignacion,
    );
    if (!asignacion) {
      throw new Error('Asignación no encontrada');
    }
    await this.verificarSinChoque(
      asignacion.id_empleado,
      horario.dia,
      horario.hora_inicio,
      horario.hora_fin,
      asignacion.id_ciclo as number,
      id,
    );
    await this.horarioRepository.actualizarHorario(id, horario);
  }

  async activarHorario(id: number): Promise<void> {
    if (!id) {
      throw new Error('El id del horario es requerido');
    }
    const horarioExistente = await this.horarioRepository.obtenerHorarioPorId(id);
    if (!horarioExistente) {
      throw new Error('Horario no encontrado');
    }
    await this.horarioRepository.activarHorario(id);
  }

  async desactivarHorario(id: number): Promise<void> {
    if (!id) {
      throw new Error('El id del horario es requerido');
    }
    const horarioExistente = await this.horarioRepository.obtenerHorarioPorId(id);
    if (!horarioExistente) {
      throw new Error('Horario no encontrado');
    }
    await this.horarioRepository.desactivarHorario(id);
  }
}
