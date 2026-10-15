import { Request, Response } from 'express';
import { GET, PATCH, POST, before, route } from 'awilix-express';
import { SuspensionServiceInterface } from '../services/interfaces/suspension.service.interface';
import { Suspension } from '../services/repositories/domain/suspension';
import { requierePermiso } from '../services/middlewares/autorizacion.middleware';
import { SuspensionesPeriodoReporte } from '../services/reportes/reportesAcademicos/reportesSuspensiones/suspensionesPeriodo/suspensionesPeriodo.reporte';
import { mensajeSeguro } from '../common/utils/mensajeSeguro';
import { fechaEmision } from '../common/utils/fechaEmision';

@route('/suspensiones')
export class SuspensionController {
  constructor(
    private suspensionService: SuspensionServiceInterface,
    private suspensionesPeriodoReporte: SuspensionesPeriodoReporte,
  ) {}
  @GET()
  @before(requierePermiso('suspensiones', 'ver'))
  public async obtenerSuspensiones(req: Request, res: Response) {
    try {
      const suspensiones = await this.suspensionService.obtenerSuspensiones();
      res.status(200).send(suspensiones);
    } catch (error) {
      res.status(500).send('Error al obtener las suspensiones');
    }
  }
  @route('/:id')
  @GET()
  @before(requierePermiso('suspensiones', 'ver'))
  public async obtenerSuspensionPorId(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const suspension = await this.suspensionService.obtenerSuspensionPorId(id);
      if (suspension) {
        res.status(200).send(suspension);
      } else if (suspension === null) {
        res.status(404).send({ message: 'Suspensión no encontrada' });
      }
    } catch (error) {
      res.status(500).send('Error al obtener la suspensión');
    }
  }
  @POST()
  @before(requierePermiso('suspensiones', 'crear'))
  public async crearSuspension(req: Request, res: Response) {
    try {
      const { id_alumno, motivo, fecha_inicio, fecha_fin, observaciones } = req.body;
      const id = await this.suspensionService.crearSuspension({
        id_alumno,
        motivo,
        fecha_inicio,
        fecha_fin,
        observaciones,
      } as Suspension);
      res.status(201).send({ id_suspension: id, message: 'Suspensión creada exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: mensajeSeguro(err) });
    }
  }
  @route('/:id')
  @PATCH()
  @before(requierePermiso('suspensiones', 'editar'))
  public async editarSuspension(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const { motivo, fecha_inicio, fecha_fin, observaciones } = req.body;
      await this.suspensionService.editarSuspension(id, { motivo, fecha_inicio, fecha_fin, observaciones } as Suspension);
      res.status(200).send({ message: 'Suspensión actualizada exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: mensajeSeguro(err) });
    }
  }
  @route('/:id/estado')
  @PATCH()
  @before(requierePermiso('suspensiones', (req: Request) => (req.body.activo ? 'activar' : 'anular')))
  public async actualizarEstadoSuspension(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const { activo } = req.body;
      if (activo) {
        await this.suspensionService.activarSuspension(id);
        res.status(200).send({ message: 'Suspensión activada exitosamente' });
      } else {
        await this.suspensionService.anularSuspension(id);
        res.status(200).send({ message: 'Suspensión anulada exitosamente' });
      }
    } catch (error) {
      res.status(500).send('Error al actualizar el estado de la suspensión');
    }
  }

  @route('/reportes/periodo')
  @GET()
  @before(requierePermiso('suspensiones', 'reporte-suspensiones'))
  public async generarReporteSuspensiones(req: Request, res: Response) {
    try {
      const { fechaInicio, fechaFin } = req.query;
      const { doc, nombreArchivo } = await this.suspensionesPeriodoReporte.generarReporte(
        String(fechaInicio),
        String(fechaFin),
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
