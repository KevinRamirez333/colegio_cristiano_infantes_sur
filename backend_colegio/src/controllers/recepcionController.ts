import { Request, Response } from 'express';
import { GET, PATCH, POST, PUT, before, route } from 'awilix-express';
import { RecepcionServiceInterface } from '../services/interfaces/recepcion.service.interface';
import { RecepcionSemanal } from '../services/repositories/domain/recepcionSemanal';
import { requierePermiso } from '../services/middlewares/autorizacion.middleware';
import { TurnosRecepcionReporte } from '../services/reportes/reportesAdministrativos/reportesRecepcion/turnosRecepcion/turnosRecepcion.reporte';
import { mensajeSeguro } from '../common/utils/mensajeSeguro';
import { obtenerInfoAutorBitacora } from '../common/utils/bitacora/obtenerInfoAutorBitacora';
import { fechaEmision } from '../common/utils/fechaEmision';

@route('/recepciones')
export class RecepcionController {
  constructor(
    private recepcionService: RecepcionServiceInterface,
    private turnosRecepcionReporte: TurnosRecepcionReporte,
  ) {}
  @GET()
  @before(requierePermiso('recepcion', 'ver'))
  public async obtenerRecepciones(req: Request, res: Response) {
    try {
      const recepciones = await this.recepcionService.obtenerRecepciones();
      res.status(200).send(recepciones);
    } catch (error) {
      res.status(500).send('Error al obtener las semanas de recepcion');
    }
  }
  @route('/:id')
  @GET()
  @before(requierePermiso('recepcion', 'ver'))
  public async obtenerRecepcionPorId(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const recepcion = await this.recepcionService.obtenerRecepcionPorId(id);
      if (recepcion) {
        res.status(200).send(recepcion);
      } else if (recepcion === null) {
        res.status(404).send({ message: 'Semana de recepcion no encontrada' });
      }
    } catch (error) {
      res.status(500).send('Error al obtener la semana de recepcion');
    }
  }
  @POST()
  @before(requierePermiso('recepcion', 'crear'))
  public async crearRecepcion(req: Request, res: Response) {
    try {
      const { id_ciclo, semana_inicio, semana_fin } = req.body;
      const id = await this.recepcionService.crearRecepcion(
        { id_ciclo, semana_inicio, semana_fin } as RecepcionSemanal,
        obtenerInfoAutorBitacora(req),
      );
      res.status(201).send({ id_recepcion: id, message: 'Semana de recepcion creada exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: mensajeSeguro(err) });
    }
  }
  @route('/:id')
  @PATCH()
  @before(requierePermiso('recepcion', 'editar'))
  public async actualizarRecepcion(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const { id_ciclo, semana_inicio, semana_fin } = req.body;
      await this.recepcionService.actualizarRecepcion(
        id,
        { id_ciclo, semana_inicio, semana_fin } as RecepcionSemanal,
        obtenerInfoAutorBitacora(req),
      );
      res.status(200).send({ message: 'Semana de recepcion actualizada exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: mensajeSeguro(err) });
    }
  }
  @route('/:id/anular')
  @PATCH()
  @before(requierePermiso('recepcion', 'anular'))
  public async anularRecepcion(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const { motivo } = req.body;
      await this.recepcionService.anularRecepcion(id, obtenerInfoAutorBitacora(req), motivo);
      res.status(200).send({ message: 'Semana de recepcion anulada exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: mensajeSeguro(err) });
    }
  }
  @route('/:id/historial-anulacion')
  @GET()
  @before(requierePermiso('recepcion', 'ver'))
  public async obtenerHistorialAnulacion(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const historial = await this.recepcionService.obtenerHistorialAnulacion(id);
      res.status(200).send(historial);
    } catch (error) {
      res.status(400).send({ message: mensajeSeguro(error, 'Error al obtener el motivo de anulación') });
    }
  }
  @route('/:id/catedraticos')
  @GET()
  @before(requierePermiso('recepcion', 'gestionar-catedraticos'))
  public async obtenerCatedraticosDeRecepcion(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const catedraticos = await this.recepcionService.obtenerCatedraticosDeRecepcion(id);
      res.status(200).send(catedraticos);
    } catch (error) {
      res.status(500).send('Error al obtener los catedraticos de la semana de recepcion');
    }
  }
  @route('/:id/catedraticos/:idEmpleado')
  @PUT()
  @before(requierePermiso('recepcion', 'gestionar-catedraticos'))
  public async asignarCatedraticoARecepcion(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const idEmpleado = parseInt(String(req.params.idEmpleado));
      const { turno } = req.body;
      await this.recepcionService.asignarCatedraticoARecepcion(id, idEmpleado, turno, obtenerInfoAutorBitacora(req));
      res.status(200).send({ message: 'Catedratico asignado correctamente a la semana de recepcion' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: mensajeSeguro(err) });
    }
  }
  @route('/:id/catedraticos/:idEmpleado/estado')
  @PATCH()
  @before(requierePermiso('recepcion', 'gestionar-catedraticos'))
  public async desvincularCatedraticoDeRecepcion(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const idEmpleado = parseInt(String(req.params.idEmpleado));
      await this.recepcionService.desvincularCatedraticoDeRecepcion(id, idEmpleado, obtenerInfoAutorBitacora(req));
      res.status(200).send({ message: 'Catedratico desvinculado correctamente de la semana de recepcion' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: mensajeSeguro(err) });
    }
  }
  @route('/reportes/turnos')
  @GET()
  @before(requierePermiso('recepcion', 'reporte-turnos'))
  public async generarReporteTurnos(req: Request, res: Response) {
    try {
      const { fechaInicio, fechaFin } = req.query;
      const { doc, nombreArchivo } = await this.turnosRecepcionReporte.generarReporte(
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
