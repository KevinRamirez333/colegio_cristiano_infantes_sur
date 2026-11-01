import { Request, Response } from 'express';
import { GET, PATCH, POST, before, route } from 'awilix-express';
import { TallaServiceInterface } from '../services/interfaces/talla.service.interface';
import { Talla } from '../services/repositories/domain/talla';
import { requierePermiso } from '../services/middlewares/autorizacion.middleware';
import { obtenerInfoAutorBitacora } from '../common/utils/bitacora/obtenerInfoAutorBitacora';
import { responderError } from '../common/errores/responderError';

@route('/tallas')
export class TallaController {
  constructor(private tallaService: TallaServiceInterface) {}
  // La usan la gestión de tallas y la de existencias de uniformes: basta con cualquiera
  // de esos dos permisos.
  @GET()
  @before(requierePermiso(['Tallas', 'ver'], ['Existencias-Uniformes', 'crear']))
  public async obtenerTallas(req: Request, res: Response) {
    try {
      const tallas = await this.tallaService.obtenerTallas();
      res.status(200).send(tallas);
    } catch (error) {
      responderError(res, error, 'Error al obtener las tallas');
    }
  }
  @route('/:id')
  @GET()
  @before(requierePermiso('Tallas', 'ver'))
  public async obtenerTallaPorId(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const talla = await this.tallaService.obtenerTallaPorId(id);
      if (talla) {
        res.status(200).send(talla);
      } else {
        res.status(404).send({ message: 'Talla no encontrada' });
      }
    } catch (error) {
      responderError(res, error, 'Error al obtener la talla');
    }
  }
  @POST()
  @before(requierePermiso('Tallas', 'crear'))
  public async crearTalla(req: Request, res: Response) {
    try {
      const { nombre } = req.body;
      const id = await this.tallaService.crearTalla({ nombre } as Talla, obtenerInfoAutorBitacora(req));
      res.status(201).send({ id_talla: id, message: 'Talla creada exitosamente' });
    } catch (error) {
      responderError(res, error, 'Ocurrió un error inesperado');
    }
  }
  @route('/:id')
  @PATCH()
  @before(requierePermiso('Tallas', 'editar'))
  public async actualizarTalla(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const { nombre } = req.body;
      await this.tallaService.actualizarTalla(id, { nombre } as Talla, obtenerInfoAutorBitacora(req));
      res.status(200).send({ message: 'Talla actualizada exitosamente' });
    } catch (error) {
      responderError(res, error, 'Ocurrió un error inesperado');
    }
  }
  @route('/:id/estado')
  @PATCH()
  @before(requierePermiso('Tallas', (req: Request) => (req.body.activo ? 'activar' : 'desactivar')))
  public async actualizarEstadoTalla(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const { activo, motivo } = req.body;
      if (activo) {
        await this.tallaService.activarTalla(id, obtenerInfoAutorBitacora(req));
        res.status(200).send({ message: 'Talla activada exitosamente' });
      } else {
        await this.tallaService.desactivarTalla(id, obtenerInfoAutorBitacora(req), motivo);
        res.status(200).send({ message: 'Talla desactivada exitosamente' });
      }
    } catch (error) {
      responderError(res, error, 'Ocurrió un error inesperado');
    }
  }
}
