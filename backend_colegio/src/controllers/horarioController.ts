import { GET, PATCH, POST, before, route } from 'awilix-express';
import { HorarioServiceInterface } from '../services/interfaces/horario.service.interface';
import { Horario } from '../services/repositories/domain/horario';
import { requierePermiso } from '../services/middlewares/autorizacion.middleware';

@route('/horarios')
export class HorarioController {
  constructor(private horarioService: HorarioServiceInterface) {}
  @GET()
  @before(requierePermiso('horarios', 'ver'))
  public async obtenerHorarios(req: any, res: any) {
    try {
      const horarios = await this.horarioService.obtenerHorarios();
      res.status(200).send(horarios);
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: err.message });
    }
  }
  @POST()
  @before(requierePermiso('horarios', 'crear'))
  public async crearHorario(req: any, res: any) {
    try {
      const { id_asignacion, dia, hora_inicio, hora_fin } = req.body;
      const id = await this.horarioService.crearHorario({
        id_asignacion,
        dia,
        hora_inicio,
        hora_fin,
      } as Horario);
      res.status(201).send({ id_horario: id, message: 'Horario creado exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: err.message });
    }
  }
  @route('/:id')
  @PATCH()
  @before(requierePermiso('horarios', 'editar'))
  public async editarHorario(req: any, res: any) {
    try {
      const id = parseInt(req.params.id);
      const { dia, hora_inicio, hora_fin } = req.body;
      await this.horarioService.editarHorario(id, { dia, hora_inicio, hora_fin } as Horario);
      res.status(200).send({ message: 'Horario actualizado exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: err.message });
    }
  }
  @route('/:id/estado')
  @PATCH()
  @before(requierePermiso('horarios', (req: any) => (req.body.activo ? 'activar' : 'desactivar')))
  public async actualizarEstadoHorario(req: any, res: any) {
    try {
      const id = parseInt(req.params.id);
      const { activo } = req.body;
      if (activo) {
        await this.horarioService.activarHorario(id);
        res.status(200).send({ message: 'Horario activado exitosamente' });
      } else {
        await this.horarioService.desactivarHorario(id);
        res.status(200).send({ message: 'Horario desactivado exitosamente' });
      }
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: err.message });
    }
  }
}
