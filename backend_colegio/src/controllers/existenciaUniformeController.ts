import { Request, Response } from 'express';
import { GET, PATCH, POST, before, route } from 'awilix-express';
import { ExistenciaUniformeServiceInterface } from '../services/interfaces/existenciaUniforme.service.interface';
import { ExistenciaUniforme } from '../services/repositories/domain/existenciaUniforme';
import { requierePermiso } from '../services/middlewares/autorizacion.middleware';
import { mensajeSeguro } from '../common/utils/mensajeSeguro';
import { obtenerInfoAutorBitacora } from '../common/utils/bitacora/obtenerInfoAutorBitacora';

@route('/existencias-uniformes')
export class ExistenciaUniformeController {
  constructor(private existenciaUniformeService: ExistenciaUniformeServiceInterface) {}
  // La usan la gestión de existencias y el registro de pago de uniformes (el catálogo de
  // uniforme + talla que se vende): basta con cualquiera de esos dos permisos.
  @GET()
  @before(requierePermiso(['Existencias-Uniformes', 'ver'], ['Pago-Uniformes', 'crear']))
  public async obtenerExistencias(req: Request, res: Response) {
    try {
      const existencias = await this.existenciaUniformeService.obtenerExistencias();
      res.status(200).send(existencias);
    } catch (error) {
      res.status(500).send('Error al obtener las existencias de uniformes');
    }
  }
  @route('/:id')
  @GET()
  @before(requierePermiso('Existencias-Uniformes', 'ver'))
  public async obtenerExistenciaPorId(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const existencia = await this.existenciaUniformeService.obtenerExistenciaPorId(id);
      if (existencia) {
        res.status(200).send(existencia);
      } else if (existencia === null) {
        res.status(404).send({ message: 'Existencia no encontrada' });
      }
    } catch (error) {
      res.status(500).send('Error al obtener la existencia');
    }
  }
  @POST()
  @before(requierePermiso('Existencias-Uniformes', 'crear'))
  public async crearExistencia(req: Request, res: Response) {
    try {
      const { id_uniforme, id_talla, existencias } = req.body;
      const id = await this.existenciaUniformeService.crearExistencia(
        { id_uniforme, id_talla, existencias } as ExistenciaUniforme,
        obtenerInfoAutorBitacora(req),
      );
      res.status(201).send({ id_uniforme_talla: id, message: 'Existencia registrada exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: mensajeSeguro(err) });
    }
  }
  @route('/:id/movimiento')
  @PATCH()
  @before(requierePermiso('Existencias-Uniformes', 'editar'))
  public async registrarMovimiento(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const { tipo_movimiento, cantidad, motivo_bitacora } = req.body;
      await this.existenciaUniformeService.registrarMovimiento(
        id,
        tipo_movimiento,
        Number(cantidad),
        obtenerInfoAutorBitacora(req),
        motivo_bitacora,
      );
      res.status(200).send({ message: 'Movimiento de existencias registrado exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: mensajeSeguro(err) });
    }
  }
  @route('/:id/estado')
  @PATCH()
  @before(requierePermiso('Existencias-Uniformes', (req: Request) => (req.body.activo ? 'activar' : 'desactivar')))
  public async actualizarEstadoExistencia(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const { activo, motivo } = req.body;
      if (activo) {
        await this.existenciaUniformeService.activarExistencia(id, obtenerInfoAutorBitacora(req));
        res.status(200).send({ message: 'Existencia activada exitosamente' });
      } else {
        await this.existenciaUniformeService.desactivarExistencia(id, obtenerInfoAutorBitacora(req), motivo);
        res.status(200).send({ message: 'Existencia desactivada exitosamente' });
      }
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: mensajeSeguro(err) });
    }
  }
}
