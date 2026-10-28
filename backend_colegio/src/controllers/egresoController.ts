import { Request, Response } from 'express';
import { GET, PATCH, POST, before, route } from 'awilix-express';
import { EgresoServiceInterface } from '../services/interfaces/egreso.service.interface';
import { Egreso } from '../services/repositories/domain/egreso';
import { requierePermiso } from '../services/middlewares/autorizacion.middleware';
import { EgresosReporte } from '../services/reportes/reportesFinancieros/reportesEgresos/egresos/egresos.reporte';
import { mensajeSeguro } from '../common/utils/mensajeSeguro';
import { fechaEmision } from '../common/utils/fechaEmision';
import { obtenerInfoAutorBitacora } from '../common/utils/bitacora/obtenerInfoAutorBitacora';

@route('/egresos')
export class EgresoController {
  constructor(
    private egresoService: EgresoServiceInterface,
    private egresosReporte: EgresosReporte,
  ) {}
  @GET()
  @before(requierePermiso('Egresos', 'ver'))
  public async obtenerEgresos(req: Request, res: Response) {
    try {
      const egresos = await this.egresoService.obtenerEgresos();
      res.status(200).send(egresos);
    } catch (error) {
      res.status(500).send({ message: 'Error al obtener los egresos' });
    }
  }
  @route('/reportes/periodo')
  @GET()
  @before(requierePermiso('Egresos', 'Reporte-Egresos'))
  public async generarReporte(req: Request, res: Response) {
    try {
      const { fechaInicio, fechaFin, idCiclo } = req.query;
      const { doc, nombreArchivo } = await this.egresosReporte.generarReporte(
        String(fechaInicio),
        String(fechaFin),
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
  @route('/:id')
  @GET()
  @before(requierePermiso('Egresos', 'ver'))
  public async obtenerEgresoPorId(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const egreso = await this.egresoService.obtenerEgresoPorId(id);
      if (egreso) {
        res.status(200).send(egreso);
      } else if (egreso === null) {
        res.status(404).send({ message: 'Egreso no encontrado' });
      }
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: mensajeSeguro(err) });
    }
  }
  @POST()
  @before(requierePermiso('Egresos', 'crear'))
  public async crearEgreso(req: Request, res: Response) {
    try {
      const { id_tipo_egreso, fecha, descripcion, monto } = req.body;
      const id = await this.egresoService.crearEgreso(
        {
          id_tipo_egreso,
          fecha,
          descripcion,
          monto,
        } as Egreso,
        obtenerInfoAutorBitacora(req),
      );
      res.status(201).send({ id_egreso: id, message: 'Egreso registrado exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: mensajeSeguro(err) });
    }
  }
  @route('/:id/anular')
  @PATCH()
  @before(requierePermiso('Egresos', 'anular'))
  public async anularEgreso(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const { motivo } = req.body;
      await this.egresoService.anularEgreso(id, obtenerInfoAutorBitacora(req), motivo);
      res.status(200).send({ message: 'Egreso anulado exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: mensajeSeguro(err) });
    }
  }
  @route('/:id/historial-anulacion')
  @GET()
  @before(requierePermiso('Egresos', 'ver'))
  public async obtenerHistorialAnulacion(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const historial = await this.egresoService.obtenerHistorialAnulacion(id);
      res.status(200).send(historial);
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: mensajeSeguro(err) });
    }
  }
}
