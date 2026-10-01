import { AlumnoServiceInterface } from './interfaces/alumno.service.interface';
import { AlumnoRepository, AlumnoSelector } from './repositories/alumno.repository';
import { Alumno } from './repositories/domain/alumno';
import { EncargadoDeAlumno } from './repositories/domain/encargadoDeAlumno';

export class AlumnoService implements AlumnoServiceInterface {
  constructor(private alumnoRepository: AlumnoRepository) {}

  async crearAlumno(alumno: Alumno): Promise<string> {
    if (!alumno.id_alumno || !alumno.nombre || !alumno.apellido) {
      throw new Error('Faltan datos para crear el estudiante');
    }
    if (alumno.cui && !/^\d{13}$/.test(alumno.cui)) {
      throw new Error('El CUI debe tener 13 dígitos.');
    }
    try {
      return await this.alumnoRepository.crearAlumno(alumno);
    } catch (error: any) {
      if (error.code === 'ER_DUP_ENTRY') {
        if (error.sqlMessage?.includes('PRIMARY')) {
          throw new Error('Ya existe un estudiante con ese código personal.');
        }
        if (error.sqlMessage?.includes('cui')) {
          throw new Error('Ya existe un estudiante registrado con ese CUI.');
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
  async desactivarAlumno(id: string): Promise<void> {
    if (!id) {
      throw new Error('El id del estudiante es requerido');
    }
    const alumnoExistente = await this.alumnoRepository.obtenerAlumnoPorId(id);
    if (!alumnoExistente) {
      throw new Error('Estudiante no encontrado');
    }
    await this.alumnoRepository.desactivarAlumno(id);
  }
  async activarAlumno(id: string): Promise<void> {
    if (!id) {
      throw new Error('El id del estudiante es requerido');
    }
    const alumnoExistente = await this.alumnoRepository.obtenerAlumnoPorId(id);
    if (!alumnoExistente) {
      throw new Error('Estudiante no encontrado');
    }
    await this.alumnoRepository.activarAlumno(id);
  }
  async actualizarAlumno(id: string, alumno: Alumno): Promise<void> {
    if (!id || !alumno.nombre || !alumno.apellido) {
      throw new Error('Faltan datos para actualizar el estudiante');
    }
    if (alumno.cui && !/^\d{13}$/.test(alumno.cui)) {
      throw new Error('El CUI debe tener 13 dígitos.');
    }
    const alumnoExistente = await this.alumnoRepository.obtenerAlumnoPorId(id);
    if (!alumnoExistente) {
      throw new Error('Estudiante no encontrado');
    }
    try {
      await this.alumnoRepository.actualizarAlumno(id, alumno);
    } catch (error: any) {
      if (error.code === 'ER_DUP_ENTRY') {
        if (error.sqlMessage?.includes('cui')) {
          throw new Error('Ya existe un estudiante registrado con ese CUI.');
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
      throw new Error('Estudiante no encontrado');
    }
    return await this.alumnoRepository.obtenerEncargadosDeAlumno(idAlumno);
  }
  async vincularEncargadoAAlumno(idAlumno: string, idEncargado: number): Promise<void> {
    if (!idAlumno || !idEncargado) {
      throw new Error('El id del estudiante y del encargado son requeridos');
    }
    const alumnoExistente = await this.alumnoRepository.obtenerAlumnoPorId(idAlumno);
    if (!alumnoExistente) {
      throw new Error('Estudiante no encontrado');
    }
    await this.alumnoRepository.vincularEncargadoAAlumno(idAlumno, idEncargado);
  }
  async desvincularEncargadoDeAlumno(idAlumno: string, idEncargado: number): Promise<void> {
    if (!idAlumno || !idEncargado) {
      throw new Error('El id del estudiante y del encargado son requeridos');
    }
    const alumnoExistente = await this.alumnoRepository.obtenerAlumnoPorId(idAlumno);
    if (!alumnoExistente) {
      throw new Error('Estudiante no encontrado');
    }
    await this.alumnoRepository.desvincularEncargadoDeAlumno(idAlumno, idEncargado);
  }
}
