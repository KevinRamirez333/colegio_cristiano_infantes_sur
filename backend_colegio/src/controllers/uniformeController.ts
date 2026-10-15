import { Request, Response } from 'express';
import { GET, PATCH, POST, before, route } from 'awilix-express';
import { UniformeServiceInterface } from '../services/interfaces/uniforme.service.interface';
import { Uniforme } from '../services/repositories/domain/uniforme';
import { requierePermiso } from '../services/middlewares/autorizacion.middleware';
import { mensajeSeguro } from '../common/utils/mensajeSeguro';

@route('/uniformes')
export class UniformeController {
  constructor(private uniformeService: UniformeServiceInterface) {}
  // La usa la gestión de uniformes y el registro de pago de uniformes: basta con
  // cualquiera de esos dos permisos.
  @GET()
  @before(requierePermiso(['uniformes', 'ver'], ['Pago-Uniformes', 'crear']))
  public async obtenerUniformes(req: Request, res: Response) {
    try {
      const uniformes = await this.uniformeService.obtenerUniformes();
      res.status(200).send(uniformes);
    } catch (error) {
      res.status(500).send('Error al obtener los uniformes');
    }
  }
  @route('/:id')
  @GET()
  @before(requierePermiso('uniformes', 'ver'))
  public async obtenerUniformePorId(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const uniforme = await this.uniformeService.obtenerUniformePorId(id);
      if (uniforme) {
        res.status(200).send(uniforme);
      } else if (uniforme === null) {
        res.status(404).send({ message: 'Uniforme no encontrado' });
      }
    } catch (error) {
      res.status(500).send('Error al obtener el uniforme');
    }
  }
  @POST()
  @before(requierePermiso('uniformes', 'crear'))
  public async crearUniforme(req: Request, res: Response) {
    try {
      const { nombre, descripcion, monto, existencias } = req.body;
      const id = await this.uniformeService.crearUniforme({ nombre, descripcion, monto, existencias } as Uniforme);
      res.status(201).send({ id_uniforme: id, message: 'Uniforme creado exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: mensajeSeguro(err) });
    }
  }
  @route('/:id')
  @PATCH()
  @before(requierePermiso('uniformes', 'editar'))
  public async actualizarUniforme(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const { nombre, descripcion, monto, existencias, motivo, fecha_modificacion } = req.body;
      await this.uniformeService.actualizarUniforme(
        id,
        { nombre, descripcion, monto, existencias } as Uniforme,
        req.usuario!.id_usuario,
        motivo ?? null,
        fecha_modificacion,
      );
      res.status(200).send({ message: 'Uniforme actualizado exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: mensajeSeguro(err) });
    }
  }
  @route('/:id/estado')
  @PATCH()
  @before(requierePermiso('uniformes', (req: Request) => (req.body.activo ? 'activar' : 'desactivar')))
  public async actualizarEstadoUniforme(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const { activo } = req.body;
      if (activo) {
        await this.uniformeService.activarUniforme(id);
        res.status(200).send({ message: 'Uniforme activado exitosamente' });
      } else {
        await this.uniformeService.desactivarUniforme(id);
        res.status(200).send({ message: 'Uniforme desactivado exitosamente' });
      }
    } catch (error) {
      res.status(500).send('Error al actualizar el estado del uniforme');
    }
  }
  @route('/:id/historial')
  @GET()
  @before(requierePermiso('uniformes', 'ver'))
  public async obtenerHistorialPrecio(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const historial = await this.uniformeService.obtenerHistorialPrecio(id);
      res.status(200).send(historial);
    } catch (error) {
      res.status(500).send({ message: 'Error al obtener el historial del uniforme' });
    }
  }
}
