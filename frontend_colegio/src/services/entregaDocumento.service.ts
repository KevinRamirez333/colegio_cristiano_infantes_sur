import api from './api';
import type { DatosEdicionEntrega, DatosNuevaEntrega, EntregaDocumento } from '@/views/gestionEntregaDocumentos/tipos';

// Encapsula las llamadas a /entregas-documentos, usado por GestionEntregaDocumento.vue.
class EntregaDocumentoService {
  async obtenerEntregas(): Promise<EntregaDocumento[]> {
    const response = await api.get('/entregas-documentos');
    return response.data;
  }

  async crearEntrega(datos: DatosNuevaEntrega): Promise<void> {
    await api.post('/entregas-documentos', datos);
  }

  async editarEntrega(datos: DatosEdicionEntrega): Promise<void> {
    await api.patch(`/entregas-documentos/${datos.id_entrega}`, {
      estado: datos.estado,
      fecha_entrega: datos.fecha_entrega,
    });
  }
}

export default new EntregaDocumentoService();
