import { AsignacionDocenteServiceInterface } from './interfaces/asignacionDocente.service.interface';
import { AsignacionDocenteRepository } from './repositories/asignacionDocente.repository';
import { CatedraticoRepository } from './repositories/catedratico.repository';
import { CicloEscolarRepository } from './repositories/cicloEscolar.repository';
import { GradoRepository } from './repositories/grado.repository';
import { GradoSeccionRepository } from './repositories/gradoSeccion.repository';
import { AsignacionDocente } from './repositories/domain/asignacionDocente';
import { InfoAutorBitacora } from './repositories/domain/bitacora';
import { validarMotivo } from '../common/utils/validarMotivo';
import { ErrorNoEncontrado } from '../common/errores/errorNoEncontrado';

export class AsignacionDocenteService implements AsignacionDocenteServiceInterface {
  constructor(
    private asignacionDocenteRepository: AsignacionDocenteRepository,
    private catedraticoRepository: CatedraticoRepository,
    private cicloEscolarRepository: CicloEscolarRepository,
    private gradoRepository: GradoRepository,
    private gradoSeccionRepository: GradoSeccionRepository,
  ) {}

  private async obtenerCicloActivo() {
    const ciclos = await this.cicloEscolarRepository.obtenerCiclos();
    const cicloActivo = ciclos.find((ciclo) => ciclo.estado === 'activo');
    if (!cicloActivo) {
      throw new Error('No hay un ciclo escolar activo');
    }
    return cicloActivo;
  }

  private async verificarCatedraticoActivo(idEmpleado: number): Promise<void> {
    const catedratico = await this.catedraticoRepository.obtenerCatedraticoPorEmpleado(idEmpleado);
    if (!catedratico || catedratico.estado !== 'activo') {
      throw new Error('El catedrático no existe o no está activo');
    }
  }

  private async verificarMateriaPerteneceAGrado(idMateria: number, idGrado: number): Promise<void> {
    const materias = await this.gradoRepository.obtenerMateriasDeGrado(idGrado);
    const materiaEnGrado = materias.find((m) => m.id_materia === idMateria);
    if (!materiaEnGrado || materiaEnGrado.estado !== 'activo') {
      throw new Error('Esta materia no está asignada a este grado');
    }
  }

  private async verificarClaseLibre(
    idMateria: number,
    idGradoSeccion: number,
    idEmpleado: number,
    idAsignacionExcluir?: number,
  ): Promise<void> {
    const activa = await this.asignacionDocenteRepository.obtenerAsignacionActivaDeClase(idMateria, idGradoSeccion);
    if (activa && activa.id_asignacion !== idAsignacionExcluir && activa.id_empleado !== idEmpleado) {
      throw new Error(
        `Ya hay un catedrático asignado a esta materia en este grado y sección: "${activa.catedratico}". Desactívalo primero si quieres reasignarla.`,
      );
    }
  }

  private async obtenerGradoSeccionValidado(idGradoSeccion: number) {
    const gradoSeccion = await this.gradoSeccionRepository.obtenerPorId(idGradoSeccion);
    if (!gradoSeccion) {
      throw new Error('La sección elegida no existe');
    }
    return gradoSeccion;
  }

  async crearAsignacion(asignacion: AsignacionDocente, infoAutor: InfoAutorBitacora): Promise<number> {
    if (!asignacion.id_empleado || !asignacion.id_materia || !asignacion.id_grado_seccion) {
      throw new Error('Faltan datos para crear la asignación');
    }
    await this.verificarCatedraticoActivo(asignacion.id_empleado);
    const gradoSeccion = await this.obtenerGradoSeccionValidado(asignacion.id_grado_seccion);
    await this.verificarMateriaPerteneceAGrado(asignacion.id_materia, gradoSeccion.id_grado);
    const cicloActivo = await this.obtenerCicloActivo();
    if (gradoSeccion.id_ciclo !== cicloActivo.id_ciclo) {
      throw new Error('La sección elegida no pertenece al ciclo activo');
    }
    await this.verificarClaseLibre(asignacion.id_materia, asignacion.id_grado_seccion, asignacion.id_empleado);
    return await this.asignacionDocenteRepository.crearAsignacion(asignacion, infoAutor);
  }

  async obtenerAsignaciones(): Promise<AsignacionDocente[]> {
    const cicloActivo = await this.obtenerCicloActivo();
    return await this.asignacionDocenteRepository.obtenerAsignacionesPorCiclo(
      cicloActivo.id_ciclo as number,
    );
  }

  async obtenerAsignacionesDeEmpleado(idEmpleado: number): Promise<AsignacionDocente[]> {
    if (!idEmpleado) {
      throw new Error('El id del empleado es requerido');
    }
    await this.verificarCatedraticoActivo(idEmpleado);
    const cicloActivo = await this.obtenerCicloActivo();
    return await this.asignacionDocenteRepository.obtenerAsignacionesDeEmpleado(
      idEmpleado,
      cicloActivo.id_ciclo as number,
    );
  }

  async editarAsignacion(id: number, asignacion: AsignacionDocente, infoAutor: InfoAutorBitacora): Promise<void> {
    if (!id || !asignacion.id_empleado || !asignacion.id_materia || !asignacion.id_grado_seccion) {
      throw new Error('Faltan datos para editar la asignación');
    }
    const asignacionExistente = await this.asignacionDocenteRepository.obtenerAsignacionPorId(id);
    if (!asignacionExistente) {
      throw new ErrorNoEncontrado('Asignación no encontrada');
    }
    await this.verificarCatedraticoActivo(asignacion.id_empleado);
    const gradoSeccion = await this.obtenerGradoSeccionValidado(asignacion.id_grado_seccion);
    await this.verificarMateriaPerteneceAGrado(asignacion.id_materia, gradoSeccion.id_grado);
    if (gradoSeccion.id_ciclo !== asignacionExistente.id_ciclo) {
      throw new Error('La sección elegida debe pertenecer al mismo ciclo de la asignación');
    }
    await this.verificarClaseLibre(asignacion.id_materia, asignacion.id_grado_seccion, asignacion.id_empleado, id);
    await this.asignacionDocenteRepository.actualizarAsignacion(id, asignacion, infoAutor);
  }

  async activarAsignacion(id: number, infoAutor: InfoAutorBitacora): Promise<void> {
    if (!id) {
      throw new Error('El id de la asignación es requerido');
    }
    const asignacionExistente = await this.asignacionDocenteRepository.obtenerAsignacionPorId(id);
    if (!asignacionExistente) {
      throw new ErrorNoEncontrado('Asignación no encontrada');
    }
    await this.verificarClaseLibre(
      asignacionExistente.id_materia,
      asignacionExistente.id_grado_seccion,
      asignacionExistente.id_empleado,
      id,
    );
    await this.asignacionDocenteRepository.activarAsignacion(id, infoAutor);
  }

  async desactivarAsignacion(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void> {
    if (!id) {
      throw new Error('El id de la asignación es requerido');
    }
    const motivoLimpio = validarMotivo(motivo, 'Debes indicar el motivo para desactivar la asignación');
    const asignacionExistente = await this.asignacionDocenteRepository.obtenerAsignacionPorId(id);
    if (!asignacionExistente) {
      throw new ErrorNoEncontrado('Asignación no encontrada');
    }
    await this.asignacionDocenteRepository.desactivarAsignacion(id, infoAutor, motivoLimpio);
  }
}
