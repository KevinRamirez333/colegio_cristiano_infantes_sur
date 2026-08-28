import { GET, PATCH, POST, route } from 'awilix-express';
import { TipoDocumentoServiceInterface } from '../services/interfaces/tipoDocumento.service.interface';
import { TipoDocumento } from '../services/repositories/domain/tipoDocumento';

@route('/tipos-documento')
export class TipoDocumentoController {
  constructor(private tipoDocumentoService: TipoDocumentoServiceInterface) {}
  @GET()
  public async obtenerTiposDocumento(req: any, res: any) {
    try {
      const tiposDocumento = await this.tipoDocumentoService.obtenerTiposDocumento();
      res.status(200).send(tiposDocumento);
    } catch (error) {
      res.status(500).send('Error al obtener los tipos de documento');
    }
  }
  @route('/:id')
  @GET()
  public async obtenerTipoDocumentoPorId(req: any, res: any) {
    try {
      const id = parseInt(req.params.id);
      const tipoDocumento = await this.tipoDocumentoService.obtenerTipoDocumentoPorId(id);
      if (tipoDocumento) {
        res.status(200).send(tipoDocumento);
      } else if (tipoDocumento === null) {
        res.status(404).send({ message: 'Tipo de documento no encontrado' });
      }
    } catch (error) {
      res.status(500).send('Error al obtener el tipo de documento');
    }
  }
  @POST()
  public async crearTipoDocumento(req: any, res: any) {
    try {
      const { nombre, descripcion } = req.body;
      const id = await this.tipoDocumentoService.crearTipoDocumento({ nombre, descripcion } as TipoDocumento);
      res.status(201).send({ id_tipo_documento: id, message: 'Tipo de documento creado exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: err.message });
    }
  }
  @route('/:id')
  @PATCH()
  public async actualizarTipoDocumento(req: any, res: any) {
    try {
      const id = parseInt(req.params.id);
      const { nombre, descripcion } = req.body;
      await this.tipoDocumentoService.actualizarTipoDocumento(id, { nombre, descripcion } as TipoDocumento);
      res.status(200).send({ message: 'Tipo de documento actualizado exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: err.message });
    }
  }
  @route('/:id/estado')
  @PATCH()
  public async actualizarEstadoTipoDocumento(req: any, res: any) {
    try {
      const id = parseInt(req.params.id);
      const { activo } = req.body;
      if (activo) {
        await this.tipoDocumentoService.activarTipoDocumento(id);
        res.status(200).send({ message: 'Tipo de documento activado exitosamente' });
      } else {
        await this.tipoDocumentoService.desactivarTipoDocumento(id);
        res.status(200).send({ message: 'Tipo de documento desactivado exitosamente' });
      }
    } catch (error) {
      res.status(500).send('Error al actualizar el estado del tipo de documento');
    }
  }
}
