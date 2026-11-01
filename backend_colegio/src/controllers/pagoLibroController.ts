import { Request, Response } from 'express';
import { GET, PATCH, POST, before, route } from 'awilix-express';
import { PagoLibroServiceInterface } from '../services/interfaces/pagoLibro.service.interface';
import { requierePermiso } from '../services/middlewares/autorizacion.middleware';
import { IngresoVentaLibroReporte } from '../services/reportes/reportesFinancieros/reportesPagoLibro/ingresoVentaLibro/ingresoVentaLibro.reporte';
import { mensajeSeguro } from '../common/utils/mensajeSeguro';
import { fechaEmision } from '../common/utils/fechaEmision';
import { obtenerInfoAutorBitacora } from '../common/utils/bitacora/obtenerInfoAutorBitacora';

@route('/pagos-libros')
export class PagoLibroController {
  constructor(
    private pagoLibroService: PagoLibroServiceInterface,
    private ingresoVentaLibroReporte: IngresoVentaLibroReporte,
  ) {}
  @GET()
  @before(requierePermiso('Pago-Libros', 'ver'))
  public async obtenerPagos(req: Request, res: Response) {
    try {
      const pagos = await this.pagoLibroService.obtenerPagos();
      res.status(200).send(pagos);
    } catch (error) {
      res.status(500).send({ message: 'Error al obtener los pagos de libros' });
    }
  }
  @route('/reportes/ingresos')
  @GET()
  @before(requierePermiso('Pago-Libros', 'Reporte-Ingresos'))
  public async generarReporte(req: Request, res: Response) {
    try {
      const { fechaInicio, fechaFin, idCiclo } = req.query;
      const { doc, nombreArchivo } = await this.ingresoVentaLibroReporte.generarReporte(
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
  @before(requierePermiso('Pago-Libros', 'ver'))
  public async obtenerPagoPorId(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const pago = await this.pagoLibroService.obtenerPagoConDetalle(id);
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
  @before(requierePermiso('Pago-Libros', 'crear'))
  public async crearPago(req: Request, res: Response) {
    try {
      const { id_encargado, id_ciclo, fecha, detalle, motivo_bitacora } = req.body;
      const id = await this.pagoLibroService.crearPago(
        id_encargado,
        id_ciclo,
        fecha,
        detalle,
        obtenerInfoAutorBitacora(req),
        motivo_bitacora,
      );
      res.status(201).send({ id_pago_libro: id, message: 'Pago de libros registrado exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: mensajeSeguro(err) });
    }
  }
  @route('/:id/anular')
  @PATCH()
  @before(requierePermiso('Pago-Libros', 'anular'))
  public async anularPago(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const { motivo } = req.body;
      await this.pagoLibroService.anularPago(id, obtenerInfoAutorBitacora(req), motivo);
      res.status(200).send({ message: 'Pago anulado exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: mensajeSeguro(err) });
    }
  }
  @route('/:id/historial-anulacion')
  @GET()
  @before(requierePermiso('Pago-Libros', 'ver'))
  public async obtenerHistorialAnulacion(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const historial = await this.pagoLibroService.obtenerHistorialAnulacion(id);
      res.status(200).send(historial);
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: mensajeSeguro(err) });
    }
  }
}
