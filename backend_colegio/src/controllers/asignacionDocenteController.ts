import { Request, Response } from 'express';
import { GET, PATCH, POST, before, route } from 'awilix-express';
import { AsignacionDocenteServiceInterface } from '../services/interfaces/asignacionDocente.service.interface';
import { AsignacionDocente } from '../services/repositories/domain/asignacionDocente';
import { requierePermiso } from '../services/middlewares/autorizacion.middleware';
import { mensajeSeguro } from '../common/utils/mensajeSeguro';
import { obtenerInfoAutorBitacora } from '../common/utils/bitacora/obtenerInfoAutorBitacora';

@route('/asignaciones-docente')
export class AsignacionDocenteController {
  constructor(private asignacionDocenteService: AsignacionDocenteServiceInterface) {}
  // No tiene pantalla propia que la liste: la usa exclusivamente horarios, para su
  // combo de asignaciones al armar un horario. Por eso el permiso es el de esa
  // pantalla ('horarios', 'ver'), no uno propio de este módulo.
  @GET()
  @before(requierePermiso('horarios', 'ver'))
  public async obtenerAsignaciones(req: Request, res: Response) {
    try {
      const asignaciones = await this.asignacionDocenteService.obtenerAsignaciones();
      res.status(200).send(asignaciones);
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: mensajeSeguro(err) });
    }
  }
  @POST()
  @before(requierePermiso('asignaciones-docente', 'crear'))
  public async crearAsignacion(req: Request, res: Response) {
    try {
      const { id_empleado, id_materia, id_grado_seccion } = req.body;
      const id = await this.asignacionDocenteService.crearAsignacion(
        {
          id_empleado,
          id_materia,
          id_grado_seccion,
        } as AsignacionDocente,
        obtenerInfoAutorBitacora(req),
      );
      res.status(201).send({ id_asignacion: id, message: 'Asignación creada exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: mensajeSeguro(err) });
    }
  }
  @route('/:id')
  @PATCH()
  @before(requierePermiso('asignaciones-docente', 'editar'))
  public async editarAsignacion(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const { id_empleado, id_materia, id_grado_seccion } = req.body;
      await this.asignacionDocenteService.editarAsignacion(
        id,
        {
          id_empleado,
          id_materia,
          id_grado_seccion,
        } as AsignacionDocente,
        obtenerInfoAutorBitacora(req),
      );
      res.status(200).send({ message: 'Asignación actualizada exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: mensajeSeguro(err) });
    }
  }
  @route('/:id/estado')
  @PATCH()
  @before(requierePermiso('asignaciones-docente', (req: Request) => (req.body.activo ? 'activar' : 'desactivar')))
  public async actualizarEstadoAsignacion(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const { activo, motivo } = req.body;
      if (activo) {
        await this.asignacionDocenteService.activarAsignacion(id, obtenerInfoAutorBitacora(req));
        res.status(200).send({ message: 'Asignación activada exitosamente' });
      } else {
        await this.asignacionDocenteService.desactivarAsignacion(id, obtenerInfoAutorBitacora(req), motivo);
        res.status(200).send({ message: 'Asignación desactivada exitosamente' });
      }
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: mensajeSeguro(err) });
    }
  }
}
