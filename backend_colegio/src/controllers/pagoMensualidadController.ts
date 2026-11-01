import { Request, Response } from 'express';
import { GET, PATCH, POST, before, route } from 'awilix-express';
import { PagoMensualidadServiceInterface } from '../services/interfaces/pagoMensualidad.service.interface';
import { requierePermiso } from '../services/middlewares/autorizacion.middleware';
import { IngresoMensualidadReporte } from '../services/reportes/reportesFinancieros/reportesPagoMensualidad/ingresoMensualidad/ingresoMensualidad.reporte';
import { SolvenciaMensualidadAlumnoReporte } from '../services/reportes/reportesFinancieros/reportesPagoMensualidad/solvenciaMensualidadAlumno/solvenciaMensualidadAlumno.reporte';
import { mensajeSeguro } from '../common/utils/mensajeSeguro';
import { fechaEmision } from '../common/utils/fechaEmision';
import { obtenerInfoAutorBitacora } from '../common/utils/bitacora/obtenerInfoAutorBitacora';

@route('/pagos-mensualidades')
export class PagoMensualidadController {
  constructor(
    private pagoMensualidadService: PagoMensualidadServiceInterface,
    private ingresoMensualidadReporte: IngresoMensualidadReporte,
    private solvenciaMensualidadAlumnoReporte: SolvenciaMensualidadAlumnoReporte,
  ) {}

  @GET()
  @before(requierePermiso('Pago-Mensualidades', 'ver'))
  public async obtenerPagos(req: Request, res: Response) {
    try {
      const pagos = await this.pagoMensualidadService.obtenerPagos();
      res.status(200).send(pagos);
    } catch (error) {
      res.status(500).send({ message: 'Error al obtener los pagos de mensualidades' });
    }
  }

  // Rutas literales antes de "/:id" para que Express no las confunda con un id.
  @route('/reportes/ingresos')
  @GET()
  @before(requierePermiso('Pago-Mensualidades', 'Reporte-Ingresos'))
  public async generarReporte(req: Request, res: Response) {
    try {
      const { fechaInicio, fechaFin, idCiclo } = req.query;
      const { doc, nombreArchivo } = await this.ingresoMensualidadReporte.generarReporte(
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

  @route('/reportes/solvencia')
  @GET()
  @before(requierePermiso('Pago-Mensualidades', 'Reporte-Solvencia'))
  public async generarReporteSolvencia(req: Request, res: Response) {
    try {
      const { idAlumno, idCiclo } = req.query;
      const { doc, nombreArchivo } = await this.solvenciaMensualidadAlumnoReporte.generarReporte(
        String(idAlumno),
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

  @route('/control')
  @GET()
  @before(requierePermiso('Control-Mensualidades', 'ver'))
  public async obtenerControlMensualidades(req: Request, res: Response) {
    try {
      const mes = parseInt(String(req.query.mes));
      if (!mes) {
        res.status(400).send({ message: 'El mes es requerido' });
        return;
      }
      const idGrado = req.query.id_grado ? parseInt(String(req.query.id_grado)) : null;
      const idGradoSeccion = req.query.id_grado_seccion ? parseInt(String(req.query.id_grado_seccion)) : null;
      const control = await this.pagoMensualidadService.obtenerControlMensualidades(mes, idGrado, idGradoSeccion);
      res.status(200).send(control);
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: mensajeSeguro(err) });
    }
  }

  @route('/meses-pendientes/:idInscripcion')
  @GET()
  @before(requierePermiso('Pago-Mensualidades', 'crear'))
  public async obtenerMesesPendientes(req: Request, res: Response) {
    try {
      const idInscripcion = parseInt(String(req.params.idInscripcion));
      const meses = await this.pagoMensualidadService.obtenerMesesPendientes(idInscripcion);
      res.status(200).send(meses);
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: mensajeSeguro(err) });
    }
  }

  @route('/:id')
  @GET()
  @before(requierePermiso('Pago-Mensualidades', 'ver'))
  public async obtenerPagoPorId(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const pago = await this.pagoMensualidadService.obtenerPagoConDetalle(id);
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
  @before(requierePermiso('Pago-Mensualidades', 'crear'))
  public async crearPago(req: Request, res: Response) {
    try {
      const { id_encargado, numero_comprobante, fecha, detalle, motivo_bitacora } = req.body;
      const id = await this.pagoMensualidadService.crearPago(
        id_encargado,
        numero_comprobante,
        fecha,
        detalle,
        obtenerInfoAutorBitacora(req),
        motivo_bitacora,
      );
      res.status(201).send({ id_pago_mensualidad: id, message: 'Pago de mensualidad registrado exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: mensajeSeguro(err) });
    }
  }

  @route('/:id/anular')
  @PATCH()
  @before(requierePermiso('Pago-Mensualidades', 'anular'))
  public async anularPago(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const { motivo } = req.body;
      await this.pagoMensualidadService.anularPago(id, obtenerInfoAutorBitacora(req), motivo);
      res.status(200).send({ message: 'Pago anulado exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: mensajeSeguro(err) });
    }
  }

  @route('/:id/historial-anulacion')
  @GET()
  @before(requierePermiso('Pago-Mensualidades', 'ver'))
  public async obtenerHistorialAnulacion(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const historial = await this.pagoMensualidadService.obtenerHistorialAnulacion(id);
      res.status(200).send(historial);
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: mensajeSeguro(err) });
    }
  }
}
