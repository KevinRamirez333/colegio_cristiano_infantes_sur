import { RecepcionDocumentoServiceInterface } from './interfaces/recepcionDocumento.service.interface';
import { RecepcionDocumentoFiltros, RecepcionDocumentoRepository } from './repositories/recepcionDocumento.repository';
import { RecepcionDocumento } from './repositories/domain/recepcionDocumento';

export class RecepcionDocumentoService implements RecepcionDocumentoServiceInterface {
  constructor(private recepcionDocumentoRepository: RecepcionDocumentoRepository) {}

  async crearRecepcion(recepcion: RecepcionDocumento): Promise<number> {
    if (!recepcion.id_alumno || !recepcion.id_tipo_documento || !recepcion.id_ciclo) {
      throw new Error('Faltan datos para crear la recepción de documento');
    }
    const recepcionExistente = await this.recepcionDocumentoRepository.obtenerRecepcionPorAlumnoTipoDocumentoCiclo(
      recepcion.id_alumno,
      recepcion.id_tipo_documento,
      recepcion.id_ciclo,
    );
    if (recepcionExistente) {
      throw new Error('Ya existe un registro de recepción para este alumno, documento y ciclo. Edítalo en vez de crear uno nuevo.');
    }
    return await this.recepcionDocumentoRepository.crearRecepcion(recepcion);
  }
  async obtenerRecepciones(filtros?: RecepcionDocumentoFiltros): Promise<RecepcionDocumento[]> {
    return await this.recepcionDocumentoRepository.obtenerRecepciones(filtros);
  }
  async obtenerRecepcionPorId(id: number): Promise<RecepcionDocumento | null> {
    if (!id) {
      throw new Error('El id de la recepción es requerido');
    }
    return await this.recepcionDocumentoRepository.obtenerRecepcionPorId(id);
  }
  async editarRecepcion(id: number, recepcion: RecepcionDocumento): Promise<void> {
    if (!id || !recepcion.estado) {
      throw new Error('Faltan datos para editar la recepción de documento');
    }
    const recepcionExistente = await this.recepcionDocumentoRepository.obtenerRecepcionPorId(id);
    if (!recepcionExistente) {
      throw new Error('Recepción no encontrada');
    }
    await this.recepcionDocumentoRepository.editarRecepcion(id, recepcion);
  }
  async anularRecepcion(id: number): Promise<void> {
    if (!id) {
      throw new Error('El id de la recepción es requerido');
    }
    const recepcionExistente = await this.recepcionDocumentoRepository.obtenerRecepcionPorId(id);
    if (!recepcionExistente) {
      throw new Error('Recepción no encontrada');
    }
    await this.recepcionDocumentoRepository.anularRecepcion(id);
  }
  async activarRecepcion(id: number): Promise<void> {
    if (!id) {
      throw new Error('El id de la recepción es requerido');
    }
    const recepcionExistente = await this.recepcionDocumentoRepository.obtenerRecepcionPorId(id);
    if (!recepcionExistente) {
      throw new Error('Recepción no encontrada');
    }
    const otraVigente = await this.recepcionDocumentoRepository.obtenerRecepcionPorAlumnoTipoDocumentoCiclo(
      recepcionExistente.id_alumno,
      recepcionExistente.id_tipo_documento,
      recepcionExistente.id_ciclo,
    );
    if (otraVigente && otraVigente.id_recepcion !== id) {
      throw new Error('Ya existe una recepción activa para este alumno, documento y ciclo. No se puede reactivar esta.');
    }
    await this.recepcionDocumentoRepository.activarRecepcion(id);
  }
}
