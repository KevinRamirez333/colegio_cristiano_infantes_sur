import api from './api';
import type { DatosEdicionRecepcion, DatosNuevaRecepcion, RecepcionDocumento } from '@/views/gestionRecepcionDocumentos/tipos';

// Encapsula las llamadas a /recepcion-documentos, usado por GestionRecepcionDocumento.vue.
class RecepcionDocumentoService {
  async obtenerRecepciones(): Promise<RecepcionDocumento[]> {
    const response = await api.get('/recepcion-documentos');
    return response.data;
  }

  async crearRecepcion(datos: DatosNuevaRecepcion): Promise<void> {
    await api.post('/recepcion-documentos', datos);
  }

  async editarRecepcion(datos: DatosEdicionRecepcion): Promise<void> {
    await api.patch(`/recepcion-documentos/${datos.id_recepcion}`, {
      estado: datos.estado,
      fecha_recepcion: datos.fecha_recepcion,
    });
  }

  async cambiarEstadoRecepcion(id_recepcion: number, activo: boolean): Promise<void> {
    await api.patch(`/recepcion-documentos/${id_recepcion}/estado`, { activo });
  }
}

export default new RecepcionDocumentoService();
