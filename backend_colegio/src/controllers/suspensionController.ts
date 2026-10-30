import { Request, Response } from 'express';
import { GET, PATCH, POST, before, route } from 'awilix-express';
import { SuspensionServiceInterface } from '../services/interfaces/suspension.service.interface';
import { Suspension } from '../services/repositories/domain/suspension';
import { requierePermiso } from '../services/middlewares/autorizacion.middleware';
import { SuspensionesPeriodoReporte } from '../services/reportes/reportesAcademicos/reportesSuspensiones/suspensionesPeriodo/suspensionesPeriodo.reporte';
import { mensajeSeguro } from '../common/utils/mensajeSeguro';
import { fechaEmision } from '../common/utils/fechaEmision';
import { obtenerInfoAutorBitacora } from '../common/utils/bitacora/obtenerInfoAutorBitacora';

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
      const id = await this.suspensionService.crearSuspension(
        {
          id_alumno,
          motivo,
          fecha_inicio,
          fecha_fin,
          observaciones,
        } as Suspension,
        obtenerInfoAutorBitacora(req),
      );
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
      await this.suspensionService.editarSuspension(
        id,
        { motivo, fecha_inicio, fecha_fin, observaciones } as Suspension,
        obtenerInfoAutorBitacora(req),
      );
      res.status(200).send({ message: 'Suspensión actualizada exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: mensajeSeguro(err) });
    }
  }
  @route('/:id/anular')
  @PATCH()
  @before(requierePermiso('suspensiones', 'anular'))
  public async anularSuspension(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      // `motivo` ya es la razón de la suspensión, por eso el de la anulación llega como motivo_bitacora.
      const { motivo_bitacora } = req.body;
      await this.suspensionService.anularSuspension(id, obtenerInfoAutorBitacora(req), motivo_bitacora);
      res.status(200).send({ message: 'Suspensión anulada exitosamente' });
    } catch (error) {
      res.status(400).send({ message: mensajeSeguro(error, 'Error al anular la suspensión') });
    }
  }
  @route('/:id/historial-anulacion')
  @GET()
  @before(requierePermiso('suspensiones', 'ver'))
  public async obtenerHistorialAnulacion(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const historial = await this.suspensionService.obtenerHistorialAnulacion(id);
      res.status(200).send(historial);
    } catch (error) {
      res.status(400).send({ message: mensajeSeguro(error, 'Error al obtener el motivo de anulación') });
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
