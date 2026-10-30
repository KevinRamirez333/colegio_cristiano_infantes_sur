import { Request, Response } from 'express';
import { GET, PATCH, POST, before, route } from 'awilix-express';
import { HorarioServiceInterface } from '../services/interfaces/horario.service.interface';
import { Horario } from '../services/repositories/domain/horario';
import { requierePermiso } from '../services/middlewares/autorizacion.middleware';
import { HorariosReporte } from '../services/reportes/reportesAcademicos/reportesHorarios/horarios/horarios.reporte';
import { mensajeSeguro } from '../common/utils/mensajeSeguro';
import { fechaEmision } from '../common/utils/fechaEmision';
import { obtenerInfoAutorBitacora } from '../common/utils/bitacora/obtenerInfoAutorBitacora';

@route('/horarios')
export class HorarioController {
  constructor(
    private horarioService: HorarioServiceInterface,
    private horariosReporte: HorariosReporte,
  ) {}
  @GET()
  @before(requierePermiso('horarios', 'ver'))
  public async obtenerHorarios(req: Request, res: Response) {
    try {
      const horarios = await this.horarioService.obtenerHorarios();
      res.status(200).send(horarios);
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: mensajeSeguro(err) });
    }
  }
  @POST()
  @before(requierePermiso('horarios', 'crear'))
  public async crearHorario(req: Request, res: Response) {
    try {
      const { id_asignacion, dia, hora_inicio, hora_fin } = req.body;
      const id = await this.horarioService.crearHorario(
        {
          id_asignacion,
          dia,
          hora_inicio,
          hora_fin,
        } as Horario,
        obtenerInfoAutorBitacora(req),
      );
      res.status(201).send({ id_horario: id, message: 'Horario creado exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: mensajeSeguro(err) });
    }
  }
  @route('/:id')
  @PATCH()
  @before(requierePermiso('horarios', 'editar'))
  public async editarHorario(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const { dia, hora_inicio, hora_fin } = req.body;
      await this.horarioService.editarHorario(
        id,
        { dia, hora_inicio, hora_fin } as Horario,
        obtenerInfoAutorBitacora(req),
      );
      res.status(200).send({ message: 'Horario actualizado exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: mensajeSeguro(err) });
    }
  }
  @route('/:id/estado')
  @PATCH()
  @before(requierePermiso('horarios', (req: Request) => (req.body.activo ? 'activar' : 'desactivar')))
  public async actualizarEstadoHorario(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const { activo, motivo } = req.body;
      if (activo) {
        await this.horarioService.activarHorario(id, obtenerInfoAutorBitacora(req));
        res.status(200).send({ message: 'Horario activado exitosamente' });
      } else {
        await this.horarioService.desactivarHorario(id, obtenerInfoAutorBitacora(req), motivo);
        res.status(200).send({ message: 'Horario desactivado exitosamente' });
      }
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: mensajeSeguro(err) });
    }
  }

  @route('/reportes')
  @GET()
  @before(requierePermiso('horarios', 'reporte-horarios'))
  public async generarReporteHorarios(req: Request, res: Response) {
    try {
      const tipo = req.query.tipo === 'docente' ? 'docente' : 'grado';
      const idGrado = req.query.idGrado ? parseInt(String(req.query.idGrado)) : null;
      const idGradoSeccion = req.query.idGradoSeccion ? parseInt(String(req.query.idGradoSeccion)) : null;
      const idDocente = req.query.idDocente ? parseInt(String(req.query.idDocente)) : null;
      const { doc, nombreArchivo } = await this.horariosReporte.generarReporte(
        { tipo, idGrado, idGradoSeccion, idDocente },
        fechaEmision(),
      );
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${nombreArchivo}"`);
      doc.pipe(res);
      doc.end();
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: mensajeSeguro(err) });
    }
  }
}
