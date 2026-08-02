import { GET, PATCH, POST, route } from 'awilix-express';
import { DocumentoServiceInterface } from '../services/interfaces/documento.service.interface';
import { Documento } from '../services/repositories/domain/documento';

@route('/documentos')
export class DocumentoController {
  constructor(private documentoService: DocumentoServiceInterface) {}
  @GET()
  public async obtenerDocumentos(req: any, res: any) {
    try {
      const documentos = await this.documentoService.obtenerDocumentos();
      res.status(200).send(documentos);
    } catch (error) {
      res.status(500).send('Error al obtener los documentos');
    }
  }
  @route('/:id')
  @GET()
  public async obtenerDocumentoPorId(req: any, res: any) {
    try {
      const id = parseInt(req.params.id);
      const documento = await this.documentoService.obtenerDocumentoPorId(id);
      if (documento) {
        res.status(200).send(documento);
      } else if (documento === null) {
        res.status(404).send({ message: 'Documento no encontrado' });
      }
    } catch (error) {
      res.status(500).send('Error al obtener el documento');
    }
  }
  @POST()
  public async crearDocumento(req: any, res: any) {
    try {
      const { nombre, descripcion } = req.body;
      const id = await this.documentoService.crearDocumento({ nombre, descripcion } as Documento);
      res.status(201).send({ id_documento: id, message: 'Documento creado exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: err.message });
    }
  }
  @route('/:id')
  @PATCH()
  public async actualizarDocumento(req: any, res: any) {
    try {
      const id = parseInt(req.params.id);
      const { nombre, descripcion } = req.body;
      await this.documentoService.actualizarDocumento(id, { nombre, descripcion } as Documento);
      res.status(200).send({ message: 'Documento actualizado exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: err.message });
    }
  }
  @route('/:id/estado')
  @PATCH()
  public async actualizarEstadoDocumento(req: any, res: any) {
    try {
      const id = parseInt(req.params.id);
      const { activo } = req.body;
      if (activo) {
        await this.documentoService.activarDocumento(id);
        res.status(200).send({ message: 'Documento activado exitosamente' });
      } else {
        await this.documentoService.desactivarDocumento(id);
        res.status(200).send({ message: 'Documento desactivado exitosamente' });
      }
    } catch (error) {
      res.status(500).send('Error al actualizar el estado del documento');
    }
  }
}
