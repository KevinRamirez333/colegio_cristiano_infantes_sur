import api from './api';
import type { DatosEdicionTipoDocumento, DatosNuevoTipoDocumento, TipoDocumento } from '@/views/gestionTiposDocumento/tipos';

// Encapsula las llamadas a /tipos-documento: lo usa tanto GestionTipoDocumento.vue (catálogo
// maestro) como CrearRecepcionDocumento.vue (datalist de documentos al registrar una recepción).
class TipoDocumentoService {
  async obtenerTiposDocumento(): Promise<TipoDocumento[]> {
    const response = await api.get('/tipos-documento');
    return response.data;
  }

  async crearTipoDocumento(datos: DatosNuevoTipoDocumento): Promise<void> {
    await api.post('/tipos-documento', datos);
  }

  async actualizarTipoDocumento(datos: DatosEdicionTipoDocumento): Promise<void> {
    await api.patch(`/tipos-documento/${datos.id_tipo_documento}`, {
      nombre: datos.nombre,
      descripcion: datos.descripcion,
    });
  }

  async cambiarEstadoTipoDocumento(id_tipo_documento: number, activo: boolean): Promise<void> {
    await api.patch(`/tipos-documento/${id_tipo_documento}/estado`, { activo });
  }
}

export default new TipoDocumentoService();
