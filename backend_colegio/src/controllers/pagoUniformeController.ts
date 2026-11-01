import { Request, Response } from 'express';
import { GET, PATCH, POST, before, route } from 'awilix-express';
import { PagoUniformeServiceInterface } from '../services/interfaces/pagoUniforme.service.interface';
import { requierePermiso } from '../services/middlewares/autorizacion.middleware';
import { IngresoVentaUniformeReporte } from '../services/reportes/reportesFinancieros/reportesPagoUniforme/ingresoVentaUniforme/ingresoVentaUniforme.reporte';
import { mensajeSeguro } from '../common/utils/mensajeSeguro';
import { fechaEmision } from '../common/utils/fechaEmision';
import { obtenerInfoAutorBitacora } from '../common/utils/bitacora/obtenerInfoAutorBitacora';

@route('/pagos-uniformes')
export class PagoUniformeController {
  constructor(
    private pagoUniformeService: PagoUniformeServiceInterface,
    private ingresoVentaUniformeReporte: IngresoVentaUniformeReporte,
  ) {}
  @GET()
  @before(requierePermiso('Pago-Uniformes', 'ver'))
  public async obtenerPagos(req: Request, res: Response) {
    try {
      const pagos = await this.pagoUniformeService.obtenerPagos();
      res.status(200).send(pagos);
    } catch (error) {
      res.status(500).send({ message: 'Error al obtener los pagos de uniformes' });
    }
  }
  @route('/reportes/ingresos')
  @GET()
  @before(requierePermiso('Pago-Uniformes', 'Reporte-Ingresos'))
  public async generarReporte(req: Request, res: Response) {
    try {
      const { fechaInicio, fechaFin, idCiclo } = req.query;
      const { doc, nombreArchivo } = await this.ingresoVentaUniformeReporte.generarReporte(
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
  @before(requierePermiso('Pago-Uniformes', 'ver'))
  public async obtenerPagoPorId(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const pago = await this.pagoUniformeService.obtenerPagoConDetalle(id);
      if (pago) {
        res.status(200).send(pago);
      } else if (pago === null) {
        res.status(404).send({ message: 'Pago no encontrado' });
      }
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: mensajeSeguro(err) });
    }
  }
  @POST()
  @before(requierePermiso('Pago-Uniformes', 'crear'))
  public async crearPago(req: Request, res: Response) {
    try {
      const { id_encargado, fecha, detalle, motivo_bitacora } = req.body;
      const id = await this.pagoUniformeService.crearPago(
        id_encargado,
        fecha,
        detalle,
        obtenerInfoAutorBitacora(req),
        motivo_bitacora,
      );
      res.status(201).send({ id_pago: id, message: 'Pago de uniformes registrado exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: mensajeSeguro(err) });
    }
  }
  @route('/:id/anular')
  @PATCH()
  @before(requierePermiso('Pago-Uniformes', 'anular'))
  public async anularPago(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const { motivo } = req.body;
      await this.pagoUniformeService.anularPago(id, obtenerInfoAutorBitacora(req), motivo);
      res.status(200).send({ message: 'Pago anulado exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: mensajeSeguro(err) });
    }
  }
  @route('/:id/historial-anulacion')
  @GET()
  @before(requierePermiso('Pago-Uniformes', 'ver'))
  public async obtenerHistorialAnulacion(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const historial = await this.pagoUniformeService.obtenerHistorialAnulacion(id);
      res.status(200).send(historial);
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: mensajeSeguro(err) });
    }
  }
}
