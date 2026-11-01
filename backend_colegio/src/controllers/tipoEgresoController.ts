import { Request, Response } from 'express';
import { GET, PATCH, POST, before, route } from 'awilix-express';
import { TipoEgresoServiceInterface } from '../services/interfaces/tipoEgreso.service.interface';
import { TipoEgreso } from '../services/repositories/domain/tipoEgreso';
import { requierePermiso } from '../services/middlewares/autorizacion.middleware';
import { obtenerInfoAutorBitacora } from '../common/utils/bitacora/obtenerInfoAutorBitacora';
import { responderError } from '../common/errores/responderError';

@route('/tipos-egreso')
export class TipoEgresoController {
  constructor(private tipoEgresoService: TipoEgresoServiceInterface) {}
  @GET()
  @before(requierePermiso('Tipos-Egreso', 'ver'))
  public async obtenerTiposEgreso(req: Request, res: Response) {
    try {
      const tipos = await this.tipoEgresoService.obtenerTiposEgreso();
      res.status(200).send(tipos);
    } catch (error) {
      responderError(res, error, 'Error al obtener los tipos de egreso');
    }
  }
  @route('/:id')
  @GET()
  @before(requierePermiso('Tipos-Egreso', 'ver'))
  public async obtenerTipoEgresoPorId(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const tipo = await this.tipoEgresoService.obtenerTipoEgresoPorId(id);
      if (tipo) {
        res.status(200).send(tipo);
      } else {
        res.status(404).send({ message: 'Tipo de egreso no encontrado' });
      }
    } catch (error) {
      responderError(res, error, 'Error al obtener el tipo de egreso');
    }
  }
  @POST()
  @before(requierePermiso('Tipos-Egreso', 'crear'))
  public async crearTipoEgreso(req: Request, res: Response) {
    try {
      const { nombre } = req.body;
      const id = await this.tipoEgresoService.crearTipoEgreso({ nombre } as TipoEgreso, obtenerInfoAutorBitacora(req));
      res.status(201).send({ id_tipo_egreso: id, message: 'Tipo de egreso creado exitosamente' });
    } catch (error) {
      responderError(res, error, 'Ocurrió un error inesperado');
    }
  }
  @route('/:id')
  @PATCH()
  @before(requierePermiso('Tipos-Egreso', 'editar'))
  public async actualizarTipoEgreso(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const { nombre } = req.body;
      await this.tipoEgresoService.actualizarTipoEgreso(id, { nombre } as TipoEgreso, obtenerInfoAutorBitacora(req));
      res.status(200).send({ message: 'Tipo de egreso actualizado exitosamente' });
    } catch (error) {
      responderError(res, error, 'Ocurrió un error inesperado');
    }
  }
  @route('/:id/estado')
  @PATCH()
  @before(requierePermiso('Tipos-Egreso', (req: Request) => (req.body.activo ? 'activar' : 'desactivar')))
  public async actualizarEstadoTipoEgreso(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const { activo, motivo } = req.body;
      if (activo) {
        await this.tipoEgresoService.activarTipoEgreso(id, obtenerInfoAutorBitacora(req));
        res.status(200).send({ message: 'Tipo de egreso activado exitosamente' });
      } else {
        await this.tipoEgresoService.desactivarTipoEgreso(id, obtenerInfoAutorBitacora(req), motivo);
        res.status(200).send({ message: 'Tipo de egreso desactivado exitosamente' });
      }
    } catch (error) {
      responderError(res, error, 'Error al actualizar el estado del tipo de egreso');
    }
  }
}
