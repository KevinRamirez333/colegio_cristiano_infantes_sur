import { Request, Response } from 'express';
import { GET, PATCH, POST, before, route } from 'awilix-express';
import { PlanillaServiceInterface } from '../services/interfaces/planilla.service.interface';
import { Planilla } from '../services/repositories/domain/planilla';
import { requierePermiso } from '../services/middlewares/autorizacion.middleware';
import { SalariosReporte } from '../services/reportes/reportesFinancieros/reportesSalarios/salarios/salarios.reporte';
import { mensajeSeguro } from '../common/utils/mensajeSeguro';
import { fechaEmision } from '../common/utils/fechaEmision';
import { obtenerInfoAutorBitacora } from '../common/utils/bitacora/obtenerInfoAutorBitacora';

@route('/planillas')
export class PlanillaController {
  constructor(
    private planillaService: PlanillaServiceInterface,
    private salariosReporte: SalariosReporte,
  ) {}
  @GET()
  @before(requierePermiso('salarios', 'ver'))
  public async obtenerPlanillas(req: Request, res: Response) {
    try {
      const planillas = await this.planillaService.obtenerPlanillas();
      res.status(200).send(planillas);
    } catch (error) {
      res.status(500).send('Error al obtener las planillas');
    }
  }
  // Ruta literal antes de "/:id" para que Express no la confunda con un id.
  @route('/reportes/periodo')
  @GET()
  @before(requierePermiso('salarios', 'Reporte-Salarios'))
  public async generarReporte(req: Request, res: Response) {
    try {
      const { meses, idCiclo } = req.query;
      const mesesSeleccionados = String(meses)
        .split(',')
        .map((mes) => Number(mes))
        .filter((mes) => !Number.isNaN(mes));
      const { doc, nombreArchivo } = await this.salariosReporte.generarReporte(
        mesesSeleccionados,
        Number(idCiclo),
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
  @route('/:id/historial-anulacion')
  @GET()
  @before(requierePermiso('salarios', 'ver'))
  public async obtenerHistorialAnulacion(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const historial = await this.planillaService.obtenerHistorialAnulacion(id);
      res.status(200).send(historial);
    } catch (error: any) {
      res.status(400).send({ message: mensajeSeguro(error, 'Error al obtener el motivo de anulación') });
    }
  }
  @route('/:id')
  @GET()
  @before(requierePermiso('salarios', 'ver'))
  public async obtenerPlanillaPorId(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const planilla = await this.planillaService.obtenerPlanillaConDetalle(id);
      if (planilla) {
        res.status(200).send(planilla);
      } else if (planilla === null) {
        res.status(404).send({ message: 'Planilla no encontrada' });
      }
    } catch (error) {
      res.status(500).send('Error al obtener la planilla');
    }
  }
  @POST()
  @before(requierePermiso('salarios', 'crear'))
  public async crearPlanilla(req: Request, res: Response) {
    try {
      const { id_ciclo, mes, fecha_pago } = req.body;
      const id = await this.planillaService.crearPlanilla(
        { id_ciclo, mes, fecha_pago } as Planilla,
        obtenerInfoAutorBitacora(req),
      );
      res.status(201).send({ id_planilla: id, message: 'Planilla generada exitosamente' });
    } catch (error: any) {
      res.status(400).send({ message: mensajeSeguro(error, 'Error al generar la planilla') });
    }
  }
  // Anular es definitivo: no existe una ruta para reactivar una planilla.
  @route('/:id/anular')
  @PATCH()
  @before(requierePermiso('salarios', 'desactivar'))
  public async anularPlanilla(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const { motivo } = req.body;
      await this.planillaService.anularPlanilla(id, obtenerInfoAutorBitacora(req), motivo);
      res.status(200).send({ message: 'Planilla anulada exitosamente' });
    } catch (error) {
      res.status(400).send({ message: mensajeSeguro(error, 'Error al anular la planilla') });
    }
  }
}
