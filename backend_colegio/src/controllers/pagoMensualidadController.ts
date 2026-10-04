import { GET, PATCH, POST, before, route } from 'awilix-express';
import { PagoMensualidadServiceInterface } from '../services/interfaces/pagoMensualidad.service.interface';
import { requierePermiso } from '../services/middlewares/autorizacion.middleware';
import { IngresoMensualidadReporte } from '../services/reportes/reportesFinancieros/reportesPagoMensualidad/ingresoMensualidad/ingresoMensualidad.reporte';
import { SolvenciaMensualidadAlumnoReporte } from '../services/reportes/reportesFinancieros/reportesPagoMensualidad/solvenciaMensualidadAlumno/solvenciaMensualidadAlumno.reporte';

@route('/pagos-mensualidades')
export class PagoMensualidadController {
  constructor(
    private pagoMensualidadService: PagoMensualidadServiceInterface,
    private ingresoMensualidadReporte: IngresoMensualidadReporte,
    private solvenciaMensualidadAlumnoReporte: SolvenciaMensualidadAlumnoReporte,
  ) {}

  @GET()
  @before(requierePermiso('Pago-Mensualidades', 'ver'))
  public async obtenerPagos(req: any, res: any) {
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
  public async generarReporte(req: any, res: any) {
    try {
      const { fechaInicio, fechaFin, idCiclo, fechaGeneracion } = req.query;
      const { doc, nombreArchivo } = await this.ingresoMensualidadReporte.generarReporte(
        String(fechaInicio),
        String(fechaFin),
        Number(idCiclo),
        String(fechaGeneracion),
      );

      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${nombreArchivo}"`);

      doc.pipe(res);
      doc.end();
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: err.message });
    }
  }

  @route('/reportes/solvencia')
  @GET()
  @before(requierePermiso('Pago-Mensualidades', 'Reporte-Solvencia'))
  public async generarReporteSolvencia(req: any, res: any) {
    try {
      const { idAlumno, idCiclo, fechaGeneracion } = req.query;
      const { doc, nombreArchivo } = await this.solvenciaMensualidadAlumnoReporte.generarReporte(
        String(idAlumno),
        Number(idCiclo),
        String(fechaGeneracion),
      );

      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${nombreArchivo}"`);

      doc.pipe(res);
      doc.end();
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: err.message });
    }
  }

  @route('/control')
  @GET()
  @before(requierePermiso('Control-Mensualidades', 'ver'))
  public async obtenerControlMensualidades(req: any, res: any) {
    try {
      const mes = parseInt(req.query.mes);
      const anio = parseInt(req.query.anio);
      if (!mes || !anio) {
        res.status(400).send({ message: 'El mes y el año son requeridos' });
        return;
      }
      const idGrado = req.query.id_grado ? parseInt(req.query.id_grado) : null;
      const idGradoSeccion = req.query.id_grado_seccion ? parseInt(req.query.id_grado_seccion) : null;
      const control = await this.pagoMensualidadService.obtenerControlMensualidades(mes, anio, idGrado, idGradoSeccion);
      res.status(200).send(control);
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: err.message });
    }
  }

  @route('/meses-pendientes/:idInscripcion')
  @GET()
  @before(requierePermiso('Pago-Mensualidades', 'crear'))
  public async obtenerMesesPendientes(req: any, res: any) {
    try {
      const idInscripcion = parseInt(req.params.idInscripcion);
      const meses = await this.pagoMensualidadService.obtenerMesesPendientes(idInscripcion);
      res.status(200).send(meses);
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: err.message });
    }
  }

  @route('/:id')
  @GET()
  @before(requierePermiso('Pago-Mensualidades', 'ver'))
  public async obtenerPagoPorId(req: any, res: any) {
    try {
      const id = parseInt(req.params.id);
      const pago = await this.pagoMensualidadService.obtenerPagoConDetalle(id);
      if (pago) {
        res.status(200).send(pago);
      } else if (pago === null) {
        res.status(404).send({ message: 'Pago no encontrado' });
      }
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: err.message });
    }
  }

  @POST()
  @before(requierePermiso('Pago-Mensualidades', 'crear'))
  public async crearPago(req: any, res: any) {
    try {
      const { id_encargado, numero_comprobante, fecha, detalle } = req.body;
      const id = await this.pagoMensualidadService.crearPago(id_encargado, numero_comprobante, fecha, detalle);
      res.status(201).send({ id_pago_mensualidad: id, message: 'Pago de mensualidad registrado exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: err.message });
    }
  }

  @route('/:id/anular')
  @PATCH()
  @before(requierePermiso('Pago-Mensualidades', 'anular'))
  public async anularPago(req: any, res: any) {
    try {
      const id = parseInt(req.params.id);
      await this.pagoMensualidadService.anularPago(id);
      res.status(200).send({ message: 'Pago anulado exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: err.message });
    }
  }
}
