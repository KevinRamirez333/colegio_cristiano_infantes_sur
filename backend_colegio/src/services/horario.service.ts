import { HorarioServiceInterface } from './interfaces/horario.service.interface';
import { FilaHorarioReporte, HorarioRepository } from './repositories/horario.repository';
import { AsignacionDocenteRepository } from './repositories/asignacionDocente.repository';
import { CicloEscolarRepository } from './repositories/cicloEscolar.repository';
import { GradoRepository } from './repositories/grado.repository';
import { SeccionRepository } from './repositories/seccion.repository';
import { CatedraticoRepository } from './repositories/catedratico.repository';
import { Horario } from './repositories/domain/horario';
import {
  CeldaHorarioReporte,
  DatosReporteHorarios,
  FiltroReporteHorarios,
  TablaHorarioReporte,
} from './interfaces/reportes/reportesAcademicos/reportesHorarios/horarios/datosReporteHorarios';

export class HorarioService implements HorarioServiceInterface {
  constructor(
    private horarioRepository: HorarioRepository,
    private asignacionDocenteRepository: AsignacionDocenteRepository,
    private cicloEscolarRepository: CicloEscolarRepository,
    private gradoRepository: GradoRepository,
    private seccionRepository: SeccionRepository,
    private catedraticoRepository: CatedraticoRepository,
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

  private async obtenerCicloActivo(): Promise<number> {
    const ciclos = await this.cicloEscolarRepository.obtenerCiclos();
    const cicloActivo = ciclos.find((ciclo) => ciclo.estado === 'activo');
    if (!cicloActivo) {
      throw new Error('No hay un ciclo escolar activo');
    }
    return cicloActivo.id_ciclo as number;
  }

  private filasACeldas(filas: FilaHorarioReporte[], modo: 'grado' | 'docente'): CeldaHorarioReporte[] {
    return filas.map((fila) => ({
      dia: fila.dia,
      horaInicio: fila.hora_inicio,
      horaFin: fila.hora_fin,
      materia: fila.materia,
      detalle: modo === 'grado' ? fila.catedratico : `${fila.grado} "${fila.seccion}"`,
    }));
  }

  async generarDatosReporteHorarios(filtro: FiltroReporteHorarios): Promise<DatosReporteHorarios> {
    const idCiclo = await this.obtenerCicloActivo();

    if (filtro.tipo === 'docente') {
      if (!filtro.idDocente) {
        throw new Error('El docente es requerido');
      }
      const catedratico = await this.catedraticoRepository.obtenerCatedraticoPorEmpleado(filtro.idDocente);
      if (!catedratico) {
        throw new Error('Docente no encontrado');
      }
      const filas = await this.horarioRepository.obtenerHorariosParaReporte({
        idCiclo,
        idEmpleado: filtro.idDocente,
      });
      return {
        tipo: 'docente',
        grado: null,
        docente: `${catedratico.nombre} ${catedratico.apellido}`,
        tablas: [{ titulo: '', celdas: this.filasACeldas(filas, 'docente') }],
      };
    }

    if (!filtro.idGrado) {
      throw new Error('El grado es requerido');
    }
    const grado = await this.gradoRepository.obtenerGradoPorId(filtro.idGrado);
    if (!grado) {
      throw new Error('Grado no encontrado');
    }

    if (filtro.idSeccion) {
      const seccion = await this.seccionRepository.obtenerSeccionPorId(filtro.idSeccion);
      if (!seccion) {
        throw new Error('Sección no encontrada');
      }
      const filas = await this.horarioRepository.obtenerHorariosParaReporte({
        idCiclo,
        idGrado: filtro.idGrado,
        idSeccion: filtro.idSeccion,
      });
      return {
        tipo: 'grado',
        grado: grado.nombre,
        docente: null,
        tablas: [{ titulo: `Sección ${seccion.nombre}`, celdas: this.filasACeldas(filas, 'grado') }],
      };
    }

    // "Todas las secciones": solo se arma una tabla por cada sección que realmente
    // tenga horario asignado (si únicamente una sección tiene materias, sale una
    // sola tabla en vez de una vacía por cada sección sin horario).
    const filas = await this.horarioRepository.obtenerHorariosParaReporte({ idCiclo, idGrado: filtro.idGrado });
    const mapaSecciones = new Map<number, { seccion: string; filas: FilaHorarioReporte[] }>();
    for (const fila of filas) {
      if (!mapaSecciones.has(fila.id_seccion)) {
        mapaSecciones.set(fila.id_seccion, { seccion: fila.seccion, filas: [] });
      }
      mapaSecciones.get(fila.id_seccion)!.filas.push(fila);
    }
    const tablas: TablaHorarioReporte[] = Array.from(mapaSecciones.values())
      .sort((a, b) => a.seccion.localeCompare(b.seccion))
      .map((grupo) => ({ titulo: `Sección ${grupo.seccion}`, celdas: this.filasACeldas(grupo.filas, 'grado') }));

    return { tipo: 'grado', grado: grado.nombre, docente: null, tablas };
  }
}
