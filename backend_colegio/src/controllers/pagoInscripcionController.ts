import { Request, Response } from 'express';
import { GET, PATCH, POST, before, route } from 'awilix-express';
import { PagoInscripcionServiceInterface } from '../services/interfaces/pagoInscripcion.service.interface';
import { requierePermiso } from '../services/middlewares/autorizacion.middleware';
import { IngresoInscripcionReporte } from '../services/reportes/reportesFinancieros/reportesPagoInscripcion/ingresoInscripcion/ingresoInscripcion.reporte';
import { mensajeSeguro } from '../common/utils/mensajeSeguro';
import { fechaEmision } from '../common/utils/fechaEmision';
import { obtenerInfoAutorBitacora } from '../common/utils/bitacora/obtenerInfoAutorBitacora';

@route('/pagos-inscripciones')
export class PagoInscripcionController {
  constructor(
    private pagoInscripcionService: PagoInscripcionServiceInterface,
    private ingresoInscripcionReporte: IngresoInscripcionReporte,
  ) {}
  @GET()
  @before(requierePermiso('Pago-Inscripciones', 'ver'))
  public async obtenerPagos(req: Request, res: Response) {
    try {
      const pagos = await this.pagoInscripcionService.obtenerPagos();
      res.status(200).send(pagos);
    } catch (error) {
      res.status(500).send({ message: 'Error al obtener los pagos de inscripción' });
    }
  }
  @route('/reportes/ingresos')
  @GET()
  @before(requierePermiso('Pago-Inscripciones', 'Reporte-Ingresos'))
  public async generarReporte(req: Request, res: Response) {
    try {
      const { fechaInicio, fechaFin, idCiclo } = req.query;
      const { doc, nombreArchivo } = await this.ingresoInscripcionReporte.generarReporte(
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
  @before(requierePermiso('Pago-Inscripciones', 'ver'))
  public async obtenerPagoPorId(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const pago = await this.pagoInscripcionService.obtenerPagoConDetalle(id);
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
  @before(requierePermiso('Pago-Inscripciones', 'crear'))
  public async crearPago(req: Request, res: Response) {
    try {
      const { id_encargado, id_ciclo, numero_comprobante, fecha, detalle } = req.body;
      const id = await this.pagoInscripcionService.crearPago(
        id_encargado,
        id_ciclo,
        numero_comprobante,
        fecha,
        detalle,
        obtenerInfoAutorBitacora(req),
      );
      res.status(201).send({ id_pago: id, message: 'Pago de inscripción registrado exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: mensajeSeguro(err) });
    }
  }
  @route('/:id/anular')
  @PATCH()
  @before(requierePermiso('Pago-Inscripciones', 'anular'))
  public async anularPago(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const { motivo } = req.body;
      await this.pagoInscripcionService.anularPago(id, obtenerInfoAutorBitacora(req), motivo);
      res.status(200).send({ message: 'Pago anulado exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: mensajeSeguro(err) });
    }
  }
  @route('/:id/historial-anulacion')
  @GET()
  @before(requierePermiso('Pago-Inscripciones', 'ver'))
  public async obtenerHistorialAnulacion(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const historial = await this.pagoInscripcionService.obtenerHistorialAnulacion(id);
      res.status(200).send(historial);
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: mensajeSeguro(err) });
    }
  }
}
