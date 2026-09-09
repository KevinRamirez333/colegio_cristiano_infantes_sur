import { GET, PATCH, POST, before, route } from 'awilix-express';
import { AdelantoServiceInterface } from '../services/interfaces/adelanto.service.interface';
import { Adelanto } from '../services/repositories/domain/adelanto';
import { requierePermiso } from '../services/middlewares/autorizacion.middleware';

@route('/adelantos')
export class AdelantoController {
  constructor(private adelantoService: AdelantoServiceInterface) {}
  @GET()
  @before(requierePermiso('adelantos', 'ver'))
  public async obtenerAdelantos(req: any, res: any) {
    try {
      const adelantos = await this.adelantoService.obtenerAdelantos();
      res.status(200).send(adelantos);
    } catch (error) {
      res.status(500).send('Error al obtener los adelantos');
    }
  }
  @route('/:id')
  @GET()
  @before(requierePermiso('adelantos', 'ver'))
  public async obtenerAdelantoPorId(req: any, res: any) {
    try {
      const id = parseInt(req.params.id);
      const adelanto = await this.adelantoService.obtenerAdelantoPorId(id);
      if (adelanto) {
        res.status(200).send(adelanto);
      } else if (adelanto === null) {
        res.status(404).send({ message: 'Adelanto no encontrado' });
      }
    } catch (error) {
      res.status(500).send('Error al obtener el adelanto');
    }
  }
  @POST()
  @before(requierePermiso('adelantos', 'crear'))
  public async crearAdelanto(req: any, res: any) {
    try {
      const { id_empleado, monto_total, fecha } = req.body;
      const id = await this.adelantoService.crearAdelanto({
        id_empleado,
        monto_total,
        fecha,
      } as Adelanto);
      res.status(201).send({ id_adelanto: id, message: 'Adelanto creado exitosamente' });
    } catch (error: any) {
      res.status(400).send({ message: error?.message ?? 'Error al crear el adelanto' });
    }
  }
  @route('/:id')
  @PATCH()
  @before(requierePermiso('adelantos', 'editar'))
  public async actualizarAdelanto(req: any, res: any) {
    try {
      const id = parseInt(req.params.id);
      const { id_empleado, monto_total, fecha } = req.body;
      await this.adelantoService.actualizarAdelanto(id, {
        id_empleado,
        monto_total,
        fecha,
      } as Adelanto);
      res.status(200).send({ message: 'Adelanto actualizado exitosamente' });
    } catch (error: any) {
      res.status(400).send({ message: error?.message ?? 'Error al actualizar el adelanto' });
    }
  }
  @route('/:id/estado')
  @PATCH()
  @before(requierePermiso('adelantos', 'anular'))
  public async actualizarEstadoAdelanto(req: any, res: any) {
    try {
      const id = parseInt(req.params.id);
      const { activo } = req.body;
      if (activo) {
        res.status(400).send({ message: 'Un adelanto anulado no se puede reactivar' });
        return;
      }
      await this.adelantoService.anularAdelanto(id);
      res.status(200).send({ message: 'Adelanto anulado exitosamente' });
    } catch (error: any) {
      res.status(400).send({ message: error?.message ?? 'Error al anular el adelanto' });
    }
  }
}
