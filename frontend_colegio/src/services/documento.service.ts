import api from './api';
import type { DatosEdicionDocumento, DatosNuevoDocumento, Documento } from '@/views/gestionDocumentos/tipos';

// Encapsula las llamadas a /documentos: lo usa tanto GestionDocumento.vue (catálogo
// maestro) como CrearEntregaDocumento.vue (datalist de documentos al registrar una entrega).
class DocumentoService {
  async obtenerDocumentos(): Promise<Documento[]> {
    const response = await api.get('/documentos');
    return response.data;
  }

  async crearDocumento(datos: DatosNuevoDocumento): Promise<void> {
    await api.post('/documentos', datos);
  }

  async actualizarDocumento(datos: DatosEdicionDocumento): Promise<void> {
    await api.patch(`/documentos/${datos.id_documento}`, {
      nombre: datos.nombre,
      descripcion: datos.descripcion,
    });
  }

  async cambiarEstadoDocumento(id_documento: number, activo: boolean): Promise<void> {
    await api.patch(`/documentos/${id_documento}/estado`, { activo });
  }
}

export default new DocumentoService();
