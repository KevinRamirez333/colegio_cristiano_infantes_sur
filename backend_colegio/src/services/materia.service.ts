import { MateriaServiceInterface } from './interfaces/materia.service.interface';
import { MateriaRepository, MateriaSelector } from './repositories/materia.repository';
import { GradoRepository } from './repositories/grado.repository';
import { Materia } from './repositories/domain/materia';
import { DatosReporteMateriasDisponibles, TablaGradoReporteMaterias } from './interfaces/reportes/reportesAcademicos/reportesMateriasDisponibles/materiasDisponibles/datosReporteMateriasDisponibles';
import { ordenarGrados } from '../common/utils/ordenGrados';

export class MateriaService implements MateriaServiceInterface {
  constructor(
    private materiaRepository: MateriaRepository,
    private gradoRepository: GradoRepository,
  ) {}

  async crearMateria(materia: Materia): Promise<number> {
    if (!materia.nombre) {
      throw new Error('El nombre de la materia es requerido');
    }
    const nombre = materia.nombre.trim().toLowerCase();
    if (!nombre) {
      throw new Error('El nombre de la materia es requerido');
    }
    const materiaExistente = await this.materiaRepository.obtenerMateriaPorNombre(nombre);
    if (materiaExistente) {
      throw new Error('Ya existe una materia con ese nombre');
    }
    return await this.materiaRepository.crearMateria({ ...materia, nombre });
  }
  async obtenerMaterias(): Promise<Materia[]> {
    return await this.materiaRepository.obtenerMaterias();
  }
  async obtenerMateriasSelector(): Promise<MateriaSelector[]> {
    return await this.materiaRepository.obtenerMateriasSelector();
  }
  async obtenerMateriaPorId(id: number): Promise<Materia | null> {
    if (!id) {
      throw new Error('El id de la materia es requerido');
    }
    return await this.materiaRepository.obtenerMateriaPorId(id);
  }
  async actualizarMateria(id: number, materia: Materia): Promise<void> {
    if (!id || !materia.nombre) {
      throw new Error('Faltan datos para actualizar la materia');
    }
    const nombre = materia.nombre.trim().toLowerCase();
    if (!nombre) {
      throw new Error('Faltan datos para actualizar la materia');
    }
    const materiaExistente = await this.materiaRepository.obtenerMateriaPorId(id);
    if (!materiaExistente) {
      throw new Error('Materia no encontrada');
    }
    const materiaConMismoNombre = await this.materiaRepository.obtenerMateriaPorNombre(nombre);
    if (materiaConMismoNombre && materiaConMismoNombre.id_materia !== id) {
      throw new Error('Ya existe una materia con ese nombre');
    }
    await this.materiaRepository.actualizarMateria(id, { ...materia, nombre });
  }
  async activarMateria(id: number): Promise<void> {
    if (!id) {
      throw new Error('El id de la materia es requerido');
    }
    const materiaExistente = await this.materiaRepository.obtenerMateriaPorId(id);
    if (!materiaExistente) {
      throw new Error('Materia no encontrada');
    }
    await this.materiaRepository.activarMateria(id);
  }
  async desactivarMateria(id: number): Promise<void> {
    if (!id) {
      throw new Error('El id de la materia es requerido');
    }
    const materiaExistente = await this.materiaRepository.obtenerMateriaPorId(id);
    if (!materiaExistente) {
      throw new Error('Materia no encontrada');
    }
    await this.materiaRepository.desactivarMateria(id);
  }

  async generarDatosReporteMateriasDisponibles(idGrado: number | null): Promise<DatosReporteMateriasDisponibles> {
    let gradoValidado = null;
    if (idGrado) {
      gradoValidado = await this.gradoRepository.obtenerGradoPorId(idGrado);
      if (!gradoValidado) {
        throw new Error('Grado no encontrado');
      }
    }

    const filas = await this.materiaRepository.obtenerMateriasParaReporte(idGrado);

    const mapaGrados = new Map<number, TablaGradoReporteMaterias>();
    for (const fila of filas) {
      if (!mapaGrados.has(fila.id_grado)) {
        mapaGrados.set(fila.id_grado, { grado: fila.grado, nivel: fila.nivel, materias: [] });
      }
      mapaGrados.get(fila.id_grado)!.materias.push({ nombre: fila.materia });
    }

    // Si se pidió un grado puntual sin materias asignadas, igual se muestra su tabla
    // vacía (en vez de devolver un PDF sin ninguna tabla y sin explicación de por qué).
    if (idGrado && !mapaGrados.has(idGrado) && gradoValidado) {
      mapaGrados.set(idGrado, { grado: gradoValidado.nombre, nivel: gradoValidado.nivel ?? '', materias: [] });
    }

    const tablas = ordenarGrados(Array.from(mapaGrados.values()));

    return { todosLosGrados: idGrado === null, tablas };
  }
}
