import { Request, Response } from 'express';
import { GET, PATCH, POST, before, route } from 'awilix-express';
import { PagoActividadServiceInterface } from '../services/interfaces/pagoActividad.service.interface';
import { requierePermiso } from '../services/middlewares/autorizacion.middleware';
import { IngresoActividadReporte } from '../services/reportes/reportesFinancieros/reportesPagoActividad/ingresoActividad/ingresoActividad.reporte';
import { ComprobanteActividadReporte } from '../services/reportes/reportesFinancieros/reportesPagoActividad/comprobanteActividad/comprobanteActividad.reporte';
import { fechaEmision } from '../common/utils/fechaEmision';
import { obtenerInfoAutorBitacora } from '../common/utils/bitacora/obtenerInfoAutorBitacora';
import { responderError } from '../common/errores/responderError';

@route('/pagos-actividades')
export class PagoActividadController {
  constructor(
    private pagoActividadService: PagoActividadServiceInterface,
    private ingresoActividadReporte: IngresoActividadReporte,
    private comprobanteActividadReporte: ComprobanteActividadReporte,
  ) {}
  @GET()
  @before(requierePermiso('Pago-Actividades', 'ver'))
  public async obtenerPagos(req: Request, res: Response) {
    try {
      const pagos = await this.pagoActividadService.obtenerPagos();
      res.status(200).send(pagos);
    } catch (error) {
      responderError(res, error, 'Error al obtener los pagos de actividades');
    }
  }
  @route('/reportes/ingresos')
  @GET()
  @before(requierePermiso('Pago-Actividades', 'Reporte-Ingresos'))
  public async generarReporte(req: Request, res: Response) {
    try {
      const { fechaInicio, fechaFin, idCiclo } = req.query;
      const { doc, nombreArchivo } = await this.ingresoActividadReporte.generarReporte(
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
      responderError(res, error, 'Ocurrió un error inesperado');
    }
  }
  @route('/:id/comprobante')
  @GET()
  @before(requierePermiso('Pago-Actividades', 'Comprobante-Pago'))
  public async generarComprobante(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const { doc, nombreArchivo } = await this.comprobanteActividadReporte.generarComprobante(id, fechaEmision());

      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${nombreArchivo}"`);

      doc.pipe(res);
      doc.end();
    } catch (error) {
      responderError(res, error, 'Ocurrió un error inesperado');
    }
  }
  @route('/:id')
  @GET()
  @before(requierePermiso('Pago-Actividades', 'ver'))
  public async obtenerPagoPorId(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const pago = await this.pagoActividadService.obtenerPagoConDetalle(id);
      if (pago) {
        res.status(200).send(pago);
      } else {
        res.status(404).send({ message: 'Pago no encontrado' });
      }
    } catch (error) {
      responderError(res, error, 'Ocurrió un error inesperado');
    }
  }
  @POST()
  @before(requierePermiso('Pago-Actividades', 'crear'))
  public async crearPago(req: Request, res: Response) {
    try {
      const { id_encargado, fecha, detalle, motivo_bitacora } = req.body;
      const id = await this.pagoActividadService.crearPago(
        id_encargado,
        fecha,
        detalle,
        obtenerInfoAutorBitacora(req),
        motivo_bitacora,
      );
      res.status(201).send({ id_pago: id, message: 'Pago de actividades registrado exitosamente' });
    } catch (error) {
      responderError(res, error, 'Ocurrió un error inesperado');
    }
  }
  @route('/:id/anular')
  @PATCH()
  @before(requierePermiso('Pago-Actividades', 'anular'))
  public async anularPago(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const { motivo } = req.body;
      await this.pagoActividadService.anularPago(id, obtenerInfoAutorBitacora(req), motivo);
      res.status(200).send({ message: 'Pago anulado exitosamente' });
    } catch (error) {
      responderError(res, error, 'Ocurrió un error inesperado');
    }
  }
  @route('/:id/historial-anulacion')
  @GET()
  @before(requierePermiso('Pago-Actividades', 'ver'))
  public async obtenerHistorialAnulacion(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const historial = await this.pagoActividadService.obtenerHistorialAnulacion(id);
      res.status(200).send(historial);
    } catch (error) {
      responderError(res, error, 'Ocurrió un error inesperado');
    }
  }
}
