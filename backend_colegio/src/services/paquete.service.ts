import { PaqueteServiceInterface } from './interfaces/paquete.service.interface';
import { PaqueteRepository } from './repositories/paquete.repository';
import { LibroRepository } from './repositories/libro.repository';
import { Paquete } from './repositories/domain/paquete';
import { PaqueteLibro } from './repositories/domain/paqueteLibro';
import { InfoAutorBitacora } from './repositories/domain/bitacora';
import { validarMotivo } from '../common/utils/validarMotivo';
import { ErrorConflicto } from '../common/errores/errorConflicto';
import { ErrorNoEncontrado } from '../common/errores/errorNoEncontrado';
import {
  DatosReporteCatalogoPaquetes,
  TablaCatalogoPaquete,
} from './interfaces/reportes/reportesAdministrativos/reportesPaquetes/catalogoPaquetes/datosReporteCatalogoPaquetes';

export class PaqueteService implements PaqueteServiceInterface {
  constructor(
    private paqueteRepository: PaqueteRepository,
    private libroRepository: LibroRepository,
  ) {}

  async crearPaquete(paquete: Paquete, infoAutor: InfoAutorBitacora): Promise<number> {
    if (!paquete.id_grado || !paquete.nombre) {
      throw new Error('El grado y el nombre del paquete son requeridos');
    }
    const nombre = paquete.nombre.trim().toLowerCase();
    if (!nombre) {
      throw new Error('El nombre del paquete es requerido');
    }
    const paqueteExistente = await this.paqueteRepository.obtenerPaquetePorNombreYGrado(
      nombre,
      paquete.id_grado,
    );
    if (paqueteExistente) {
      throw new ErrorConflicto('Ya existe un paquete con ese nombre en este grado');
    }
    return await this.paqueteRepository.crearPaquete({ ...paquete, nombre }, infoAutor);
  }
  async obtenerPaquetes(): Promise<Paquete[]> {
    return await this.paqueteRepository.obtenerPaquetes();
  }
  async obtenerPaquetePorId(id: number): Promise<Paquete | null> {
    if (!id) {
      throw new Error('El id del paquete es requerido');
    }
    return await this.paqueteRepository.obtenerPaquetePorId(id);
  }
  async actualizarPaquete(id: number, paquete: Paquete, infoAutor: InfoAutorBitacora): Promise<void> {
    if (!id || !paquete.id_grado || !paquete.nombre) {
      throw new Error('Faltan datos para actualizar el paquete');
    }
    const nombre = paquete.nombre.trim().toLowerCase();
    if (!nombre) {
      throw new Error('Faltan datos para actualizar el paquete');
    }
    const paqueteExistente = await this.paqueteRepository.obtenerPaquetePorId(id);
    if (!paqueteExistente) {
      throw new ErrorNoEncontrado('Paquete no encontrado');
    }
    const paqueteConMismoNombre = await this.paqueteRepository.obtenerPaquetePorNombreYGrado(
      nombre,
      paquete.id_grado,
    );
    if (paqueteConMismoNombre && paqueteConMismoNombre.id_paquete !== id) {
      throw new ErrorConflicto('Ya existe un paquete con ese nombre en este grado');
    }
    await this.paqueteRepository.actualizarPaquete(id, { ...paquete, nombre }, infoAutor);
  }
  async activarPaquete(id: number, infoAutor: InfoAutorBitacora): Promise<void> {
    if (!id) {
      throw new Error('El id del paquete es requerido');
    }
    const paqueteExistente = await this.paqueteRepository.obtenerPaquetePorId(id);
    if (!paqueteExistente) {
      throw new ErrorNoEncontrado('Paquete no encontrado');
    }
    await this.paqueteRepository.activarPaquete(id, infoAutor);
  }
  async desactivarPaquete(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void> {
    if (!id) {
      throw new Error('El id del paquete es requerido');
    }
    const motivoLimpio = validarMotivo(motivo, 'Debes indicar el motivo para desactivar el paquete');
    const paqueteExistente = await this.paqueteRepository.obtenerPaquetePorId(id);
    if (!paqueteExistente) {
      throw new ErrorNoEncontrado('Paquete no encontrado');
    }
    await this.paqueteRepository.desactivarPaquete(id, infoAutor, motivoLimpio);
  }
  async obtenerLibrosDePaquete(idPaquete: number): Promise<PaqueteLibro[]> {
    if (!idPaquete) {
      throw new Error('El id del paquete es requerido');
    }
    const paqueteExistente = await this.paqueteRepository.obtenerPaquetePorId(idPaquete);
    if (!paqueteExistente) {
      throw new ErrorNoEncontrado('Paquete no encontrado');
    }
    return await this.paqueteRepository.obtenerLibrosDePaquete(idPaquete);
  }
  async asignarLibroAPaquete(idPaquete: number, idLibro: number, infoAutor: InfoAutorBitacora): Promise<void> {
    if (!idPaquete || !idLibro) {
      throw new Error('El id del paquete y del libro son requeridos');
    }
    const paqueteExistente = await this.paqueteRepository.obtenerPaquetePorId(idPaquete);
    if (!paqueteExistente) {
      throw new ErrorNoEncontrado('Paquete no encontrado');
    }
    const gradosDelLibro = await this.libroRepository.obtenerGradosDeLibro(idLibro);
    const perteneceAlGrado = gradosDelLibro.some(
      (lg) => lg.id_grado === paqueteExistente.id_grado && lg.estado === 'activo',
    );
    if (!perteneceAlGrado) {
      throw new Error('Este libro no está asignado al grado de este paquete');
    }
    await this.paqueteRepository.asignarLibroAPaquete(idPaquete, idLibro, infoAutor);
  }
  async desactivarLibroDePaquete(idPaquete: number, idLibro: number, infoAutor: InfoAutorBitacora): Promise<void> {
    if (!idPaquete || !idLibro) {
      throw new Error('El id del paquete y del libro son requeridos');
    }
    const paqueteExistente = await this.paqueteRepository.obtenerPaquetePorId(idPaquete);
    if (!paqueteExistente) {
      throw new ErrorNoEncontrado('Paquete no encontrado');
    }
    await this.paqueteRepository.desactivarLibroDePaquete(idPaquete, idLibro, infoAutor);
  }
  async generarDatosReporteCatalogoPaquetes(): Promise<DatosReporteCatalogoPaquetes> {
    const filas = await this.paqueteRepository.obtenerContenidoParaReporte();

    const mapaPaquetes = new Map<number, TablaCatalogoPaquete>();
    for (const fila of filas) {
      if (!mapaPaquetes.has(fila.id_paquete)) {
        mapaPaquetes.set(fila.id_paquete, {
          paquete: fila.paquete,
          grado: fila.grado,
          estadoPaquete: fila.estado_paquete,
          libros: [],
        });
      }
      if (fila.id_libro) {
        mapaPaquetes.get(fila.id_paquete)!.libros.push({
          nombre: fila.libro as string,
          monto: Number(fila.monto),
          estado: fila.estado_libro as 'activo' | 'inactivo',
        });
      }
    }

    return { tablas: Array.from(mapaPaquetes.values()) };
  }
}
