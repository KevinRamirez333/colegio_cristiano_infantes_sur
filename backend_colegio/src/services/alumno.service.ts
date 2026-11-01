import { AlumnoServiceInterface } from './interfaces/alumno.service.interface';
import { AlumnoRepository, AlumnoSelector, ResultadoActivacionAlumno } from './repositories/alumno.repository';
import { Alumno } from './repositories/domain/alumno';
import { EncargadoDeAlumno } from './repositories/domain/encargadoDeAlumno';
import { InfoAutorBitacora } from './repositories/domain/bitacora';
import { validarMotivo } from '../common/utils/validarMotivo';
import { ErrorConflicto } from '../common/errores/errorConflicto';
import { ErrorNoEncontrado } from '../common/errores/errorNoEncontrado';

export class AlumnoService implements AlumnoServiceInterface {
  constructor(private alumnoRepository: AlumnoRepository) {}

  // La dirección es obligatoria: se necesita para ubicar al alumno ante cualquier eventualidad.
  private validarDireccion(alumno: Alumno): void {
    if (!alumno.direccion?.trim()) {
      throw new Error('La dirección del estudiante es requerida');
    }
    alumno.direccion = alumno.direccion.trim();
  }

  async crearAlumno(alumno: Alumno, infoAutor: InfoAutorBitacora): Promise<string> {
    if (!alumno.id_alumno || !alumno.nombre || !alumno.apellido) {
      throw new Error('Faltan datos para crear el estudiante');
    }
    this.validarDireccion(alumno);
    if (alumno.cui && !/^\d{13}$/.test(alumno.cui)) {
      throw new Error('El CUI debe tener 13 dígitos.');
    }
    try {
      return await this.alumnoRepository.crearAlumno(alumno, infoAutor);
    } catch (error: any) {
      if (error.code === 'ER_DUP_ENTRY') {
        if (error.sqlMessage?.includes('PRIMARY')) {
          throw new ErrorConflicto('Ya existe un estudiante con ese código personal.');
        }
        if (error.sqlMessage?.includes('cui')) {
          throw new ErrorConflicto('Ya existe un estudiante registrado con ese CUI.');
        }
      }
      throw error;
    }
  }
  async obtenerAlumnos(): Promise<Alumno[]> {
    return await this.alumnoRepository.obtenerAlumnos();
  }
  async obtenerAlumnosSelector(): Promise<AlumnoSelector[]> {
    return await this.alumnoRepository.obtenerAlumnosSelector();
  }
  async obtenerAlumnoPorId(id: string): Promise<Alumno | null> {
    if (!id) {
      throw new Error('El id del estudiante es requerido');
    }
    return await this.alumnoRepository.obtenerAlumnoPorId(id);
  }
  async desactivarAlumno(id: string, infoAutor: InfoAutorBitacora, motivo: string): Promise<void> {
    if (!id) {
      throw new Error('El id del estudiante es requerido');
    }
    const motivoLimpio = validarMotivo(motivo, 'Debes indicar el motivo para desactivar al estudiante');
    const alumnoExistente = await this.alumnoRepository.obtenerAlumnoPorId(id);
    if (!alumnoExistente) {
      throw new ErrorNoEncontrado('Estudiante no encontrado');
    }
    await this.alumnoRepository.desactivarAlumno(id, infoAutor, motivoLimpio);
  }
  async activarAlumno(id: string, infoAutor: InfoAutorBitacora, motivo: string): Promise<ResultadoActivacionAlumno> {
    if (!id) {
      throw new Error('El id del estudiante es requerido');
    }
    const motivoLimpio = validarMotivo(motivo, 'Debes indicar el motivo para reactivar al estudiante');
    const alumnoExistente = await this.alumnoRepository.obtenerAlumnoPorId(id);
    if (!alumnoExistente) {
      throw new ErrorNoEncontrado('Estudiante no encontrado');
    }
    return await this.alumnoRepository.activarAlumno(id, infoAutor, motivoLimpio);
  }
  async actualizarAlumno(id: string, alumno: Alumno, infoAutor: InfoAutorBitacora): Promise<void> {
    if (!id || !alumno.nombre || !alumno.apellido) {
      throw new Error('Faltan datos para actualizar el estudiante');
    }
    this.validarDireccion(alumno);
    if (alumno.cui && !/^\d{13}$/.test(alumno.cui)) {
      throw new Error('El CUI debe tener 13 dígitos.');
    }
    const alumnoExistente = await this.alumnoRepository.obtenerAlumnoPorId(id);
    if (!alumnoExistente) {
      throw new ErrorNoEncontrado('Estudiante no encontrado');
    }
    try {
      await this.alumnoRepository.actualizarAlumno(id, alumno, infoAutor);
    } catch (error: any) {
      if (error.code === 'ER_DUP_ENTRY') {
        if (error.sqlMessage?.includes('cui')) {
          throw new ErrorConflicto('Ya existe un estudiante registrado con ese CUI.');
        }
      }
      throw error;
    }
  }
  async obtenerEncargadosDeAlumno(idAlumno: string): Promise<EncargadoDeAlumno[]> {
    if (!idAlumno) {
      throw new Error('El id del estudiante es requerido');
    }
    const alumnoExistente = await this.alumnoRepository.obtenerAlumnoPorId(idAlumno);
    if (!alumnoExistente) {
      throw new ErrorNoEncontrado('Estudiante no encontrado');
    }
    return await this.alumnoRepository.obtenerEncargadosDeAlumno(idAlumno);
  }
  async vincularEncargadoAAlumno(idAlumno: string, idEncargado: number, infoAutor: InfoAutorBitacora): Promise<void> {
    if (!idAlumno || !idEncargado) {
      throw new Error('El id del estudiante y del encargado son requeridos');
    }
    const alumnoExistente = await this.alumnoRepository.obtenerAlumnoPorId(idAlumno);
    if (!alumnoExistente) {
      throw new ErrorNoEncontrado('Estudiante no encontrado');
    }
    await this.alumnoRepository.vincularEncargadoAAlumno(idAlumno, idEncargado, infoAutor);
  }
  async desvincularEncargadoDeAlumno(
    idAlumno: string,
    idEncargado: number,
    infoAutor: InfoAutorBitacora,
    motivo: string,
  ): Promise<void> {
    if (!idAlumno || !idEncargado) {
      throw new Error('El id del estudiante y del encargado son requeridos');
    }
    const motivoLimpio = validarMotivo(motivo, 'Debes indicar el motivo para desvincular al encargado');
    const alumnoExistente = await this.alumnoRepository.obtenerAlumnoPorId(idAlumno);
    if (!alumnoExistente) {
      throw new ErrorNoEncontrado('Estudiante no encontrado');
    }
    await this.alumnoRepository.desvincularEncargadoDeAlumno(idAlumno, idEncargado, infoAutor, motivoLimpio);
  }
}
