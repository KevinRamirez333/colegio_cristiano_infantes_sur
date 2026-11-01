import { CatedraticoServiceInterface } from './interfaces/catedratico.service.interface';
import { CatedraticoRepository } from './repositories/catedratico.repository';
import { EmpleadoRepository } from './repositories/empleado.repository';
import { AsignacionDocenteRepository } from './repositories/asignacionDocente.repository';
import { GradoRepository } from './repositories/grado.repository';
import { GradoSeccionRepository } from './repositories/gradoSeccion.repository';
import { MateriaRepository } from './repositories/materia.repository';
import { CicloEscolarRepository } from './repositories/cicloEscolar.repository';
import { Catedratico } from './repositories/domain/catedratico';
import { AsignacionDocente } from './repositories/domain/asignacionDocente';
import { ResultadoAsignacionMasiva } from './repositories/domain/resultadoAsignacionMasiva';
import { CatedraticoSelector } from './repositories/catedratico.repository';
import { InfoAutorBitacora } from './repositories/domain/bitacora';
import { ErrorNoEncontrado } from '../common/errores/errorNoEncontrado';

export class CatedraticoService implements CatedraticoServiceInterface {
  constructor(
    private catedraticoRepository: CatedraticoRepository,
    private empleadoRepository: EmpleadoRepository,
    private asignacionDocenteRepository: AsignacionDocenteRepository,
    private gradoRepository: GradoRepository,
    private gradoSeccionRepository: GradoSeccionRepository,
    private materiaRepository: MateriaRepository,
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

  private async obtenerCatedraticoExistente(idEmpleado: number): Promise<Catedratico> {
    const catedratico = await this.catedraticoRepository.obtenerCatedraticoPorEmpleado(idEmpleado);
    if (!catedratico) {
      throw new Error('El catedrático no existe');
    }
    return catedratico;
  }

  private async verificarCatedraticoActivo(idEmpleado: number): Promise<void> {
    const catedratico = await this.obtenerCatedraticoExistente(idEmpleado);
    if (catedratico.estado !== 'activo') {
      throw new Error('El catedrático no existe o no está activo');
    }
  }

  async obtenerAsignacionesDelCatedratico(idEmpleado: number): Promise<AsignacionDocente[]> {
    if (!idEmpleado) {
      throw new Error('El id del empleado es requerido');
    }
    await this.obtenerCatedraticoExistente(idEmpleado);
    const cicloActivo = await this.obtenerCicloActivo();
    return await this.asignacionDocenteRepository.obtenerAsignacionesDeEmpleado(
      idEmpleado,
      cicloActivo.id_ciclo as number,
    );
  }

  async asignarGradoCompletoACatedratico(
    idEmpleado: number,
    idGradoSeccion: number,
    infoAutor: InfoAutorBitacora,
  ): Promise<ResultadoAsignacionMasiva> {
    if (!idEmpleado || !idGradoSeccion) {
      throw new Error('Faltan datos para la asignación masiva');
    }
    await this.verificarCatedraticoActivo(idEmpleado);
    const gradoSeccion = await this.gradoSeccionRepository.obtenerPorId(idGradoSeccion);
    if (!gradoSeccion) {
      throw new Error('La sección elegida no existe');
    }
    const cicloActivo = await this.obtenerCicloActivo();
    if (gradoSeccion.id_ciclo !== cicloActivo.id_ciclo) {
      throw new Error('La sección elegida no pertenece al ciclo activo');
    }
    const materiasDelGrado = await this.gradoRepository.obtenerMateriasDeGrado(gradoSeccion.id_grado);
    const materiasActivas = materiasDelGrado.filter((materia) => materia.estado === 'activo');
    const resultado: ResultadoAsignacionMasiva = { creadas: 0, omitidas: [] };
    const porCrear: AsignacionDocente[] = [];
    for (const materia of materiasActivas) {
      const activa = await this.asignacionDocenteRepository.obtenerAsignacionActivaDeClase(
        materia.id_materia,
        idGradoSeccion,
      );
      if (activa && activa.id_empleado !== idEmpleado) {
        resultado.omitidas.push({
          id_materia: materia.id_materia,
          materia: materia.nombre,
          motivo: `Ya asignada a ${activa.catedratico}`,
        });
        continue;
      }
      porCrear.push({
        id_empleado: idEmpleado,
        id_materia: materia.id_materia,
        id_grado_seccion: idGradoSeccion,
      });
    }
    // Todas las asignaciones se crean en una sola transacción: o se crean todas o ninguna.
    await this.asignacionDocenteRepository.crearAsignaciones(porCrear, infoAutor);
    resultado.creadas = porCrear.length;
    return resultado;
  }

  async asignarMateriaATodosLosGradosACatedratico(
    idEmpleado: number,
    idMateria: number,
    infoAutor: InfoAutorBitacora,
  ): Promise<ResultadoAsignacionMasiva> {
    if (!idEmpleado || !idMateria) {
      throw new Error('Faltan datos para la asignación masiva');
    }
    await this.verificarCatedraticoActivo(idEmpleado);
    const cicloActivo = await this.obtenerCicloActivo();
    const gradosDeLaMateria = await this.materiaRepository.obtenerGradosDeMateria(idMateria);
    const resultado: ResultadoAsignacionMasiva = { creadas: 0, omitidas: [] };
    const porCrear: AsignacionDocente[] = [];
    for (const grado of gradosDeLaMateria) {
      const seccionesDelGrado = await this.gradoSeccionRepository.obtenerPorGradoYCiclo(
        grado.id_grado,
        cicloActivo.id_ciclo as number,
      );
      const seccionesActivas = seccionesDelGrado.filter((gradoSeccion) => gradoSeccion.estado === 'activo');
      for (const gradoSeccion of seccionesActivas) {
        const idGradoSeccion = gradoSeccion.id_grado_seccion as number;
        const activa = await this.asignacionDocenteRepository.obtenerAsignacionActivaDeClase(
          idMateria,
          idGradoSeccion,
        );
        if (activa && activa.id_empleado !== idEmpleado) {
          resultado.omitidas.push({
            id_grado: grado.id_grado,
            grado: grado.nombre,
            id_seccion: gradoSeccion.id_seccion,
            seccion: gradoSeccion.seccion,
            motivo: `Ya asignada a ${activa.catedratico}`,
          });
          continue;
        }
        porCrear.push({
          id_empleado: idEmpleado,
          id_materia: idMateria,
          id_grado_seccion: idGradoSeccion,
        });
      }
    }
    // Todas las asignaciones se crean en una sola transacción: o se crean todas o ninguna.
    await this.asignacionDocenteRepository.crearAsignaciones(porCrear, infoAutor);
    resultado.creadas = porCrear.length;
    return resultado;
  }

  async obtenerCatedraticos(): Promise<Catedratico[]> {
    return await this.catedraticoRepository.obtenerCatedraticos();
  }
  async obtenerCatedraticosSelector(): Promise<CatedraticoSelector[]> {
    return await this.catedraticoRepository.obtenerCatedraticosSelector();
  }
  async obtenerCatedraticoPorEmpleado(idEmpleado: number): Promise<Catedratico | null> {
    if (!idEmpleado) {
      throw new Error('El id del empleado es requerido');
    }
    return await this.catedraticoRepository.obtenerCatedraticoPorEmpleado(idEmpleado);
  }
  async marcarCatedratico(idEmpleado: number, infoAutor: InfoAutorBitacora): Promise<void> {
    if (!idEmpleado) {
      throw new Error('El id del empleado es requerido');
    }
    const empleadoExistente = await this.empleadoRepository.obtenerEmpleadoPorId(idEmpleado);
    if (!empleadoExistente) {
      throw new ErrorNoEncontrado('Empleado no encontrado');
    }
    await this.catedraticoRepository.marcarCatedratico(idEmpleado, infoAutor);
  }
  async desmarcarCatedratico(idEmpleado: number, infoAutor: InfoAutorBitacora): Promise<void> {
    if (!idEmpleado) {
      throw new Error('El id del empleado es requerido');
    }
    const empleadoExistente = await this.empleadoRepository.obtenerEmpleadoPorId(idEmpleado);
    if (!empleadoExistente) {
      throw new ErrorNoEncontrado('Empleado no encontrado');
    }
    await this.catedraticoRepository.desmarcarCatedratico(idEmpleado, infoAutor);
  }
}
