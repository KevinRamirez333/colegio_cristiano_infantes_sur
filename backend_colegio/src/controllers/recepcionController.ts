import { GET, PATCH, POST, PUT, before, route } from 'awilix-express';
import { RecepcionServiceInterface } from '../services/interfaces/recepcion.service.interface';
import { RecepcionSemanal } from '../services/repositories/domain/recepcionSemanal';
import { requierePermiso } from '../services/middlewares/autorizacion.middleware';
import { TurnosRecepcionReporte } from '../services/reportes/reportesAdministrativos/reportesRecepcion/turnosRecepcion/turnosRecepcion.reporte';

@route('/recepciones')
export class RecepcionController {
  constructor(
    private recepcionService: RecepcionServiceInterface,
    private turnosRecepcionReporte: TurnosRecepcionReporte,
  ) {}
  @GET()
  @before(requierePermiso('recepcion', 'ver'))
  public async obtenerRecepciones(req: any, res: any) {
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
  public async obtenerRecepcionPorId(req: any, res: any) {
    try {
      const id = parseInt(req.params.id);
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
  public async crearRecepcion(req: any, res: any) {
    try {
      const { id_ciclo, semana_inicio, semana_fin } = req.body;
      const id = await this.recepcionService.crearRecepcion({
        id_ciclo,
        semana_inicio,
        semana_fin,
      } as RecepcionSemanal);
      res.status(201).send({ id_recepcion: id, message: 'Semana de recepcion creada exitosamente' });
    } catch (error) {
      res.status(500).send('Error al crear la semana de recepcion');
    }
  }
  @route('/:id')
  @PATCH()
  @before(requierePermiso('recepcion', 'editar'))
  public async actualizarRecepcion(req: any, res: any) {
    try {
      const id = parseInt(req.params.id);
      const { id_ciclo, semana_inicio, semana_fin } = req.body;
      await this.recepcionService.actualizarRecepcion(id, {
        id_ciclo,
        semana_inicio,
        semana_fin,
      } as RecepcionSemanal);
      res.status(200).send({ message: 'Semana de recepcion actualizada exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: err.message });
    }
  }
  @route('/:id/estado')
  @PATCH()
  @before(requierePermiso('recepcion', (req: any) => (req.body.activo ? 'activar' : 'anular')))
  public async actualizarEstadoRecepcion(req: any, res: any) {
    try {
      const id = parseInt(req.params.id);
      const { activo } = req.body;
      if (activo) {
        await this.recepcionService.activarRecepcion(id);
        res.status(200).send({ message: 'Semana de recepcion activada exitosamente' });
      } else {
        await this.recepcionService.anularRecepcion(id);
        res.status(200).send({ message: 'Semana de recepcion anulada exitosamente' });
      }
    } catch (error) {
      res.status(500).send('Error al actualizar el estado de la semana de recepcion');
    }
  }
  @route('/:id/catedraticos')
  @GET()
  @before(requierePermiso('recepcion', 'gestionar-catedraticos'))
  public async obtenerCatedraticosDeRecepcion(req: any, res: any) {
    try {
      const id = parseInt(req.params.id);
      const catedraticos = await this.recepcionService.obtenerCatedraticosDeRecepcion(id);
      res.status(200).send(catedraticos);
    } catch (error) {
      res.status(500).send('Error al obtener los catedraticos de la semana de recepcion');
    }
  }
  @route('/:id/catedraticos/:idEmpleado')
  @PUT()
  @before(requierePermiso('recepcion', 'gestionar-catedraticos'))
  public async asignarCatedraticoARecepcion(req: any, res: any) {
    try {
      const id = parseInt(req.params.id);
      const idEmpleado = parseInt(req.params.idEmpleado);
      const { turno } = req.body;
      await this.recepcionService.asignarCatedraticoARecepcion(id, idEmpleado, turno);
      res.status(200).send({ message: 'Catedratico asignado correctamente a la semana de recepcion' });
    } catch (error) {
      res.status(500).send('Error al asignar el catedratico a la semana de recepcion');
    }
  }
  @route('/:id/catedraticos/:idEmpleado/estado')
  @PATCH()
  @before(requierePermiso('recepcion', 'gestionar-catedraticos'))
  public async desvincularCatedraticoDeRecepcion(req: any, res: any) {
    try {
      const id = parseInt(req.params.id);
      const idEmpleado = parseInt(req.params.idEmpleado);
      await this.recepcionService.desvincularCatedraticoDeRecepcion(id, idEmpleado);
      res.status(200).send({ message: 'Catedratico desvinculado correctamente de la semana de recepcion' });
    } catch (error) {
      res.status(500).send('Error al desvincular el catedratico de la semana de recepcion');
    }
  }
  @route('/reportes/turnos')
  @GET()
  @before(requierePermiso('recepcion', 'reporte-turnos'))
  public async generarReporteTurnos(req: any, res: any) {
    try {
      const { fechaInicio, fechaFin, fechaGeneracion } = req.query;
      const { doc, nombreArchivo } = await this.turnosRecepcionReporte.generarReporte(
        String(fechaInicio),
        String(fechaFin),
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
}
