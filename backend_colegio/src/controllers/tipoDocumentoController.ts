import { Request, Response } from 'express';
import { GET, PATCH, POST, before, route } from 'awilix-express';
import { TipoDocumentoServiceInterface } from '../services/interfaces/tipoDocumento.service.interface';
import { TipoDocumento } from '../services/repositories/domain/tipoDocumento';
import { requierePermiso } from '../services/middlewares/autorizacion.middleware';
import { mensajeSeguro } from '../common/utils/mensajeSeguro';
import { obtenerInfoAutorBitacora } from '../common/utils/bitacora/obtenerInfoAutorBitacora';

@route('/tipos-documento')
export class TipoDocumentoController {
  constructor(private tipoDocumentoService: TipoDocumentoServiceInterface) {}
  // La usan la gestión de tipos de documento y las pantallas de entrega-documentos
  // (listado y modal de creación) y recepcion-de-documentos (idem): basta con
  // cualquiera de esos permisos.
  @GET()
  @before(
    requierePermiso(
      ['tipos-de-documento', 'ver'],
      ['entrega-documentos', 'ver'],
      ['entrega-documentos', 'crear'],
      ['recepcion-de-documentos', 'ver'],
      ['recepcion-de-documentos', 'crear'],
    ),
  )
  public async obtenerTiposDocumento(req: Request, res: Response) {
    try {
      const tiposDocumento = await this.tipoDocumentoService.obtenerTiposDocumento();
      res.status(200).send(tiposDocumento);
    } catch (error) {
      res.status(500).send('Error al obtener los tipos de documento');
    }
  }
  @route('/:id')
  @GET()
  @before(requierePermiso('tipos-de-documento', 'ver'))
  public async obtenerTipoDocumentoPorId(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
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
  @before(requierePermiso('tipos-de-documento', 'crear'))
  public async crearTipoDocumento(req: Request, res: Response) {
    try {
      const { nombre, descripcion } = req.body;
      const id = await this.tipoDocumentoService.crearTipoDocumento(
        { nombre, descripcion } as TipoDocumento,
        obtenerInfoAutorBitacora(req),
      );
      res.status(201).send({ id_tipo_documento: id, message: 'Tipo de documento creado exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: mensajeSeguro(err) });
    }
  }
  @route('/:id')
  @PATCH()
  @before(requierePermiso('tipos-de-documento', 'editar'))
  public async actualizarTipoDocumento(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const { nombre, descripcion } = req.body;
      await this.tipoDocumentoService.actualizarTipoDocumento(
        id,
        { nombre, descripcion } as TipoDocumento,
        obtenerInfoAutorBitacora(req),
      );
      res.status(200).send({ message: 'Tipo de documento actualizado exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: mensajeSeguro(err) });
    }
  }
  @route('/:id/estado')
  @PATCH()
  @before(requierePermiso('tipos-de-documento', (req: Request) => (req.body.activo ? 'activar' : 'desactivar')))
  public async actualizarEstadoTipoDocumento(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const { activo, motivo } = req.body;
      if (activo) {
        await this.tipoDocumentoService.activarTipoDocumento(id, obtenerInfoAutorBitacora(req));
        res.status(200).send({ message: 'Tipo de documento activado exitosamente' });
      } else {
        await this.tipoDocumentoService.desactivarTipoDocumento(id, obtenerInfoAutorBitacora(req), motivo);
        res.status(200).send({ message: 'Tipo de documento desactivado exitosamente' });
      }
    } catch (error) {
      res.status(400).send({ message: mensajeSeguro(error, 'Error al actualizar el estado del tipo de documento') });
    }
  }
}
