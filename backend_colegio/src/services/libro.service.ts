import { LibroServiceInterface } from './interfaces/libro.service.interface';
import { LibroRepository } from './repositories/libro.repository';
import { Libro } from './repositories/domain/libro';
import { LibroGrado } from './repositories/domain/libroGrado';
import { HistorialPrecioLibro } from './repositories/domain/historialPrecioLibro';
import { EditorialRepository } from './repositories/editorial.repository';
import { InfoAutorBitacora } from './repositories/domain/bitacora';
import { TIPOS_MOVIMIENTO_EXISTENCIA, TipoMovimientoExistencia } from './repositories/domain/movimientoExistencia';
import { validarMotivo } from '../common/utils/validarMotivo';
import { ErrorConflicto } from '../common/errores/errorConflicto';
import { ErrorNoEncontrado } from '../common/errores/errorNoEncontrado';

export class LibroService implements LibroServiceInterface {
  constructor(
    private libroRepository: LibroRepository,
    private editorialRepository: EditorialRepository,
  ) {}

  // La editorial es obligatoria. Al asignar una distinta a la actual debe estar activa;
  // si el libro conserva la suya (aunque se haya desactivado después) no se reclama.
  private async validarEditorial(idEditorial: number, idEditorialActual?: number): Promise<void> {
    if (!idEditorial || !Number.isInteger(Number(idEditorial))) {
      throw new Error('La editorial del libro es requerida');
    }
    const editorial = await this.editorialRepository.obtenerEditorialPorId(Number(idEditorial));
    if (!editorial) {
      throw new Error('La editorial seleccionada no existe');
    }
    if (editorial.estado !== 'activo' && Number(idEditorial) !== idEditorialActual) {
      throw new Error('La editorial seleccionada está inactiva');
    }
  }

  async crearLibro(libro: Libro, infoAutor: InfoAutorBitacora): Promise<number> {
    if (!libro.nombre) {
      throw new Error('El nombre del libro es requerido');
    }
    const nombre = libro.nombre.trim().toLowerCase();
    if (!nombre) {
      throw new Error('El nombre del libro es requerido');
    }
    if (libro.monto === undefined || libro.monto === null) {
      throw new Error('El monto del libro es requerido');
    }
    if (isNaN(libro.monto) || libro.monto < 0) {
      throw new Error('El monto del libro debe ser mayor o igual a 0');
    }
    let existencias = libro.existencias;
    if (existencias === undefined || existencias === null) {
      existencias = 0;
    } else if (!Number.isInteger(existencias) || existencias < 0) {
      throw new Error('Las existencias del libro deben ser un número entero mayor o igual a 0');
    }
    await this.validarEditorial(libro.id_editorial);
    const libroExistente = await this.libroRepository.obtenerLibroPorNombre(nombre);
    if (libroExistente) {
      throw new ErrorConflicto('Ya existe un libro con ese nombre');
    }
    return await this.libroRepository.crearLibro({ ...libro, nombre, existencias }, infoAutor);
  }
  async obtenerLibros(): Promise<Libro[]> {
    return await this.libroRepository.obtenerLibros();
  }
  async obtenerLibroPorId(id: number): Promise<Libro | null> {
    if (!id) {
      throw new Error('El id del libro es requerido');
    }
    return await this.libroRepository.obtenerLibroPorId(id);
  }
  async actualizarLibro(id: number, libro: Libro, infoAutor: InfoAutorBitacora, motivo: string | null): Promise<void> {
    if (!id || !libro.nombre) {
      throw new Error('Faltan datos para actualizar el libro');
    }
    const nombre = libro.nombre.trim().toLowerCase();
    if (!nombre) {
      throw new Error('Faltan datos para actualizar el libro');
    }
    if (libro.monto === undefined || libro.monto === null) {
      throw new Error('El monto del libro es requerido');
    }
    if (isNaN(libro.monto) || libro.monto < 0) {
      throw new Error('El monto del libro debe ser mayor o igual a 0');
    }
    const libroExistente = await this.libroRepository.obtenerLibroPorId(id);
    if (!libroExistente) {
      throw new ErrorNoEncontrado('Libro no encontrado');
    }
    await this.validarEditorial(libro.id_editorial, libroExistente.id_editorial);
    const libroConMismoNombre = await this.libroRepository.obtenerLibroPorNombre(nombre);
    if (libroConMismoNombre && libroConMismoNombre.id_libro !== id) {
      throw new ErrorConflicto('Ya existe un libro con ese nombre');
    }
    // Las existencias no se editan aquí (ver registrarMovimiento).
    await this.libroRepository.actualizarLibro(id, { ...libro, nombre }, infoAutor, motivo);
  }
  // Las existencias de un libro ya creado solo cambian con entradas y salidas, siempre con motivo.
  async registrarMovimiento(
    id: number,
    tipo: TipoMovimientoExistencia,
    cantidad: number,
    infoAutor: InfoAutorBitacora,
    motivo: string,
  ): Promise<void> {
    if (!id) {
      throw new Error('El id del libro es requerido');
    }
    if (!TIPOS_MOVIMIENTO_EXISTENCIA.includes(tipo)) {
      throw new Error('El tipo de movimiento debe ser entrada o salida');
    }
    if (!Number.isInteger(cantidad) || cantidad <= 0) {
      throw new Error('La cantidad debe ser un número entero mayor a 0');
    }
    const motivoLimpio = validarMotivo(motivo, 'Debes indicar el motivo del movimiento de existencias');
    const libroExistente = await this.libroRepository.obtenerLibroPorId(id);
    if (!libroExistente) {
      throw new ErrorNoEncontrado('Libro no encontrado');
    }
    await this.libroRepository.registrarMovimiento(id, tipo, cantidad, infoAutor, motivoLimpio);
  }
  async activarLibro(id: number, infoAutor: InfoAutorBitacora): Promise<void> {
    if (!id) {
      throw new Error('El id del libro es requerido');
    }
    const libroExistente = await this.libroRepository.obtenerLibroPorId(id);
    if (!libroExistente) {
      throw new ErrorNoEncontrado('Libro no encontrado');
    }
    await this.libroRepository.activarLibro(id, infoAutor);
  }
  async desactivarLibro(id: number, infoAutor: InfoAutorBitacora): Promise<void> {
    if (!id) {
      throw new Error('El id del libro es requerido');
    }
    const libroExistente = await this.libroRepository.obtenerLibroPorId(id);
    if (!libroExistente) {
      throw new ErrorNoEncontrado('Libro no encontrado');
    }
    await this.libroRepository.desactivarLibro(id, infoAutor);
  }
  async obtenerGradosDeLibro(idLibro: number): Promise<LibroGrado[]> {
    if (!idLibro) {
      throw new Error('El id del libro es requerido');
    }
    const libroExistente = await this.libroRepository.obtenerLibroPorId(idLibro);
    if (!libroExistente) {
      throw new ErrorNoEncontrado('Libro no encontrado');
    }
    return await this.libroRepository.obtenerGradosDeLibro(idLibro);
  }
  async asignarGradoALibro(idLibro: number, idGrado: number, infoAutor: InfoAutorBitacora): Promise<void> {
    if (!idLibro || !idGrado) {
      throw new Error('El id del libro y del grado son requeridos');
    }
    const libroExistente = await this.libroRepository.obtenerLibroPorId(idLibro);
    if (!libroExistente) {
      throw new ErrorNoEncontrado('Libro no encontrado');
    }
    await this.libroRepository.asignarGradoALibro(idLibro, idGrado, infoAutor);
  }
  async desactivarGradoDeLibro(idLibro: number, idGrado: number, infoAutor: InfoAutorBitacora): Promise<void> {
    if (!idLibro || !idGrado) {
      throw new Error('El id del libro y del grado son requeridos');
    }
    const libroExistente = await this.libroRepository.obtenerLibroPorId(idLibro);
    if (!libroExistente) {
      throw new ErrorNoEncontrado('Libro no encontrado');
    }
    await this.libroRepository.desactivarGradoDeLibro(idLibro, idGrado, infoAutor);
  }
  async obtenerHistorialPrecio(idLibro: number): Promise<HistorialPrecioLibro[]> {
    if (!idLibro) {
      throw new Error('El id del libro es requerido');
    }
    const libroExistente = await this.libroRepository.obtenerLibroPorId(idLibro);
    if (!libroExistente) {
      throw new ErrorNoEncontrado('Libro no encontrado');
    }
    return await this.libroRepository.obtenerHistorialPrecio(idLibro);
  }
}
