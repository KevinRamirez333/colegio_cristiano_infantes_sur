import { HorarioServiceInterface } from './interfaces/horario.service.interface';
import { FilaHorarioReporte, HorarioRepository } from './repositories/horario.repository';
import { AsignacionDocenteRepository } from './repositories/asignacionDocente.repository';
import { CicloEscolarRepository } from './repositories/cicloEscolar.repository';
import { GradoRepository } from './repositories/grado.repository';
import { GradoSeccionRepository } from './repositories/gradoSeccion.repository';
import { CatedraticoRepository } from './repositories/catedratico.repository';
import { Horario } from './repositories/domain/horario';
import { InfoAutorBitacora } from './repositories/domain/bitacora';
import { validarMotivo } from '../common/utils/validarMotivo';
import { capitalizarTexto } from '../common/utils/capitalizarTexto';
import { ErrorNoEncontrado } from '../common/errores/errorNoEncontrado';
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
    private gradoSeccionRepository: GradoSeccionRepository,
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

  // Una sección no puede tener dos clases a la misma hora, aunque sean de materias o catedráticos
  // distintos (si no, los horarios se intercalan).
  private async verificarSeccionLibre(
    idGradoSeccion: number,
    dia: string,
    horaInicio: string,
    horaFin: string,
    idHorarioExcluir?: number,
  ): Promise<void> {
    const choque = await this.horarioRepository.existeChoqueDeSeccion(
      idGradoSeccion,
      dia,
      horaInicio,
      horaFin,
      idHorarioExcluir,
    );
    if (choque) {
      throw new Error(
        `La sección ya tiene ${capitalizarTexto(choque.materia)} el ${choque.dia} de ${choque.hora_inicio.slice(0, 5)} a ${choque.hora_fin.slice(0, 5)}. Elige otro horario.`,
      );
    }
  }

  async crearHorario(horario: Horario, infoAutor: InfoAutorBitacora): Promise<number> {
    if (!horario.id_asignacion || !horario.dia || !horario.hora_inicio || !horario.hora_fin) {
      throw new Error('Faltan datos para crear el horario');
    }
    this.validarRangoHoras(horario.hora_inicio, horario.hora_fin);
    const asignacion = await this.asignacionDocenteRepository.obtenerAsignacionPorId(
      horario.id_asignacion,
    );
    if (!asignacion) {
      throw new ErrorNoEncontrado('Asignación no encontrada');
    }
    await this.verificarSinChoque(
      asignacion.id_empleado,
      horario.dia,
      horario.hora_inicio,
      horario.hora_fin,
      asignacion.id_ciclo as number,
    );
    await this.verificarSeccionLibre(
      asignacion.id_grado_seccion,
      horario.dia,
      horario.hora_inicio,
      horario.hora_fin,
    );
    return await this.horarioRepository.crearHorario(horario, infoAutor);
  }

  async obtenerHorarios(): Promise<Horario[]> {
    const ciclos = await this.cicloEscolarRepository.obtenerCiclos();
    const cicloActivo = ciclos.find((ciclo) => ciclo.estado === 'activo');
    if (!cicloActivo) {
      throw new Error('No hay un ciclo escolar activo');
    }
    return await this.horarioRepository.obtenerHorariosPorCiclo(cicloActivo.id_ciclo as number);
  }

  async editarHorario(id: number, horario: Horario, infoAutor: InfoAutorBitacora): Promise<void> {
    if (!id || !horario.dia || !horario.hora_inicio || !horario.hora_fin) {
      throw new Error('Faltan datos para editar el horario');
    }
    this.validarRangoHoras(horario.hora_inicio, horario.hora_fin);
    const horarioExistente = await this.horarioRepository.obtenerHorarioPorId(id);
    if (!horarioExistente) {
      throw new ErrorNoEncontrado('Horario no encontrado');
    }
    const asignacion = await this.asignacionDocenteRepository.obtenerAsignacionPorId(
      horarioExistente.id_asignacion,
    );
    if (!asignacion) {
      throw new ErrorNoEncontrado('Asignación no encontrada');
    }
    await this.verificarSinChoque(
      asignacion.id_empleado,
      horario.dia,
      horario.hora_inicio,
      horario.hora_fin,
      asignacion.id_ciclo as number,
      id,
    );
    await this.verificarSeccionLibre(
      asignacion.id_grado_seccion,
      horario.dia,
      horario.hora_inicio,
      horario.hora_fin,
      id,
    );
    await this.horarioRepository.actualizarHorario(id, horario, infoAutor);
  }

  async activarHorario(id: number, infoAutor: InfoAutorBitacora): Promise<void> {
    if (!id) {
      throw new Error('El id del horario es requerido');
    }
    const horarioExistente = await this.horarioRepository.obtenerHorarioPorId(id);
    if (!horarioExistente) {
      throw new ErrorNoEncontrado('Horario no encontrado');
    }
    const asignacion = await this.asignacionDocenteRepository.obtenerAsignacionPorId(
      horarioExistente.id_asignacion,
    );
    if (!asignacion) {
      throw new ErrorNoEncontrado('Asignación no encontrada');
    }
    if (asignacion.estado !== 'activo') {
      throw new Error('Primero reactiva la asignación docente de este horario');
    }
    // Mientras estuvo inactivo pudo crearse otro horario en su lugar: se revisa igual que al crear.
    await this.verificarSinChoque(
      asignacion.id_empleado,
      horarioExistente.dia,
      horarioExistente.hora_inicio,
      horarioExistente.hora_fin,
      asignacion.id_ciclo as number,
      id,
    );
    await this.verificarSeccionLibre(
      asignacion.id_grado_seccion,
      horarioExistente.dia,
      horarioExistente.hora_inicio,
      horarioExistente.hora_fin,
      id,
    );
    await this.horarioRepository.activarHorario(id, infoAutor);
  }

  async desactivarHorario(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void> {
    if (!id) {
      throw new Error('El id del horario es requerido');
    }
    const motivoLimpio = validarMotivo(motivo, 'Debes indicar el motivo para desactivar el horario');
    const horarioExistente = await this.horarioRepository.obtenerHorarioPorId(id);
    if (!horarioExistente) {
      throw new ErrorNoEncontrado('Horario no encontrado');
    }
    await this.horarioRepository.desactivarHorario(id, infoAutor, motivoLimpio);
  }

  private async obtenerCicloActivo(): Promise<number> {
    const ciclos = await this.cicloEscolarRepository.obtenerCiclos();
    const cicloActivo = ciclos.find((ciclo) => ciclo.estado === 'activo');
    if (!cicloActivo) {
      throw new Error('No hay un ciclo escolar activo');
    }
    return cicloActivo.id_ciclo as number;
  }

  // El "docente titular" de una tabla es quien da más de 2 materias DISTINTAS dentro de
  // ella: a partir de ahí se asume que es el maestro de grado/sección y repetir su
  // nombre en cada celda es ruido. Los docentes auxiliares (educación física, inglés,
  // etc., normalmente 1-2 materias) siguen mostrando su nombre en cada celda.
  private calcularDocenteTitular(filas: FilaHorarioReporte[]): string | null {
    const materiasPorDocente = new Map<string, Set<string>>();
    for (const fila of filas) {
      if (!materiasPorDocente.has(fila.catedratico)) {
        materiasPorDocente.set(fila.catedratico, new Set());
      }
      materiasPorDocente.get(fila.catedratico)!.add(fila.materia);
    }
    let titular: string | null = null;
    let maxMaterias = 2;
    for (const [docente, materias] of materiasPorDocente) {
      if (materias.size > maxMaterias) {
        maxMaterias = materias.size;
        titular = docente;
      }
    }
    return titular;
  }

  private filasACeldas(
    filas: FilaHorarioReporte[],
    modo: 'grado' | 'docente',
    docenteTitular: string | null = null,
  ): CeldaHorarioReporte[] {
    return filas.map((fila) => ({
      dia: fila.dia,
      horaInicio: fila.hora_inicio,
      horaFin: fila.hora_fin,
      materia: fila.materia,
      detalle:
        modo === 'docente'
          ? `${capitalizarTexto(fila.grado)} "${fila.seccion.toUpperCase()}"`
          : fila.catedratico === docenteTitular
            ? ''
            : fila.catedratico,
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
        throw new ErrorNoEncontrado('Docente no encontrado');
      }
      const filas = await this.horarioRepository.obtenerHorariosParaReporte({
        idCiclo,
        idEmpleado: filtro.idDocente,
      });
      return {
        tipo: 'docente',
        grado: null,
        nivel: null,
        docente: `${catedratico.nombre} ${catedratico.apellido}`,
        tablas: [{ titulo: '', docenteTitular: null, celdas: this.filasACeldas(filas, 'docente') }],
      };
    }

    if (!filtro.idGrado) {
      throw new Error('El grado es requerido');
    }
    const grado = await this.gradoRepository.obtenerGradoPorId(filtro.idGrado);
    if (!grado) {
      throw new ErrorNoEncontrado('Grado no encontrado');
    }

    if (filtro.idGradoSeccion) {
      const gradoSeccion = await this.gradoSeccionRepository.obtenerPorId(filtro.idGradoSeccion);
      if (!gradoSeccion) {
        throw new ErrorNoEncontrado('Sección no encontrada');
      }
      const filas = await this.horarioRepository.obtenerHorariosParaReporte({
        idCiclo,
        idGrado: filtro.idGrado,
        idGradoSeccion: filtro.idGradoSeccion,
      });
      const docenteTitular = this.calcularDocenteTitular(filas);
      return {
        tipo: 'grado',
        grado: grado.nombre,
        nivel: grado.nivel ?? null,
        docente: null,
        tablas: [
          {
            titulo: `Sección ${(gradoSeccion.seccion ?? '').toUpperCase()}`,
            docenteTitular,
            celdas: this.filasACeldas(filas, 'grado', docenteTitular),
          },
        ],
      };
    }

    // "Todas las secciones": solo se arma una tabla por cada sección que realmente
    // tenga horario asignado (si únicamente una sección tiene materias, sale una
    // sola tabla en vez de una vacía por cada sección sin horario).
    const filas = await this.horarioRepository.obtenerHorariosParaReporte({ idCiclo, idGrado: filtro.idGrado });
    const mapaSecciones = new Map<number, { seccion: string; filas: FilaHorarioReporte[] }>();
    for (const fila of filas) {
      if (!mapaSecciones.has(fila.id_grado_seccion)) {
        mapaSecciones.set(fila.id_grado_seccion, { seccion: fila.seccion, filas: [] });
      }
      mapaSecciones.get(fila.id_grado_seccion)!.filas.push(fila);
    }
    const tablas: TablaHorarioReporte[] = Array.from(mapaSecciones.values())
      .sort((a, b) => a.seccion.localeCompare(b.seccion))
      .map((grupo) => {
        const docenteTitular = this.calcularDocenteTitular(grupo.filas);
        return {
          titulo: `Sección ${grupo.seccion.toUpperCase()}`,
          docenteTitular,
          celdas: this.filasACeldas(grupo.filas, 'grado', docenteTitular),
        };
      });

    return { tipo: 'grado', grado: grado.nombre, nivel: grado.nivel ?? null, docente: null, tablas };
  }
}
