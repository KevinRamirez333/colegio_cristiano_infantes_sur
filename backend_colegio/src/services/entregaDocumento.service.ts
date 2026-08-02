import { EntregaDocumentoServiceInterface } from './interfaces/entregaDocumento.service.interface';
import { EntregaDocumentoFiltros, EntregaDocumentoRepository } from './repositories/entregaDocumento.repository';
import { EntregaDocumento } from './repositories/domain/entregaDocumento';

export class EntregaDocumentoService implements EntregaDocumentoServiceInterface {
  constructor(private entregaDocumentoRepository: EntregaDocumentoRepository) {}

  async crearEntrega(entrega: EntregaDocumento): Promise<number> {
    if (!entrega.id_alumno || !entrega.id_documento || !entrega.id_ciclo) {
      throw new Error('Faltan datos para crear la entrega de documento');
    }
    const entregaExistente = await this.entregaDocumentoRepository.obtenerEntregaPorAlumnoDocumentoCiclo(
      entrega.id_alumno,
      entrega.id_documento,
      entrega.id_ciclo,
    );
    if (entregaExistente) {
      throw new Error('Ya existe un registro de entrega para este alumno, documento y ciclo. Edítalo en vez de crear uno nuevo.');
    }
    return await this.entregaDocumentoRepository.crearEntrega(entrega);
  }
  async obtenerEntregas(filtros?: EntregaDocumentoFiltros): Promise<EntregaDocumento[]> {
    return await this.entregaDocumentoRepository.obtenerEntregas(filtros);
  }
  async obtenerEntregaPorId(id: number): Promise<EntregaDocumento | null> {
    if (!id) {
      throw new Error('El id de la entrega es requerido');
    }
    return await this.entregaDocumentoRepository.obtenerEntregaPorId(id);
  }
  async editarEntrega(id: number, entrega: EntregaDocumento): Promise<void> {
    if (!id || !entrega.estado) {
      throw new Error('Faltan datos para editar la entrega de documento');
    }
    const entregaExistente = await this.entregaDocumentoRepository.obtenerEntregaPorId(id);
    if (!entregaExistente) {
      throw new Error('Entrega no encontrada');
    }
    await this.entregaDocumentoRepository.editarEntrega(id, entrega);
  }
}
