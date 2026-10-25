import { Request, Response } from 'express';
import { GET, PATCH, POST, before, route } from 'awilix-express';
import { ActividadServiceInterface } from '../services/interfaces/actividad.service.interface';
import { Actividad } from '../services/repositories/domain/actividad';
import { requierePermiso } from '../services/middlewares/autorizacion.middleware';
import { mensajeSeguro } from '../common/utils/mensajeSeguro';
import { ActividadesProgramadasReporte } from '../services/reportes/reportesAcademicos/reportesActividades/actividadesProgramadas/actividadesProgramadas.reporte';
import { fechaEmision } from '../common/utils/fechaEmision';
import { obtenerInfoAutorBitacora } from '../common/utils/bitacora/obtenerInfoAutorBitacora';

@route('/actividades')
export class ActividadController {
  constructor(
    private actividadService: ActividadServiceInterface,
    private actividadesProgramadasReporte: ActividadesProgramadasReporte,
  ) {}
  // Lo consulta, además de la propia pantalla de actividades, pago-actividades (para
  // su combo de actividades al crear un pago). Los campos de más que no usa
  // (descripción, tipo, fecha, hora) no son datos sensibles, así que no amerita un
  // endpoint aparte tipo selector. Basta con cualquiera de esos permisos.
  @GET()
  @before(requierePermiso(['actividades', 'ver'], ['Pago-Actividades', 'crear']))
  public async obtenerActividades(req: Request, res: Response) {
    try {
      const actividades = await this.actividadService.obtenerActividades();
      res.status(200).send(actividades);
    } catch (error) {
      res.status(500).send('Error al obtener las actividades');
    }
  }
  @route('/:id')
  @GET()
  @before(requierePermiso('actividades', 'ver'))
  public async obtenerActividadPorId(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const actividad = await this.actividadService.obtenerActividadPorId(id);
      if (actividad) {
        res.status(200).send(actividad);
      } else if (actividad === null) {
        res.status(404).send({ message: 'Actividad no encontrada' });
      }
    } catch (error) {
      res.status(500).send('Error al obtener la actividad');
    }
  }
  @POST()
  @before(requierePermiso('actividades', 'crear'))
  public async crearActividad(req: Request, res: Response) {
    try {
      const { nombre, descripcion, tipo, monto, fecha_actividad, hora_inicio } = req.body;
      const id = await this.actividadService.crearActividad(
        {
          nombre,
          descripcion,
          tipo,
          monto,
          fecha_actividad,
          hora_inicio,
        } as Actividad,
        obtenerInfoAutorBitacora(req),
      );
      res.status(201).send({ id_actividad: id, message: 'Actividad creada exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: mensajeSeguro(err) });
    }
  }
  @route('/:id')
  @PATCH()
  @before(requierePermiso('actividades', 'editar'))
  public async actualizarActividad(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const { nombre, descripcion, tipo, monto, fecha_actividad, hora_inicio, motivo } = req.body;
      await this.actividadService.actualizarActividad(
        id,
        {
          nombre,
          descripcion,
          tipo,
          monto,
          fecha_actividad,
          hora_inicio,
        } as Actividad,
        obtenerInfoAutorBitacora(req),
        motivo ?? null,
      );
      res.status(200).send({ message: 'Actividad actualizada exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: mensajeSeguro(err) });
    }
  }
  @route('/:id/estado')
  @PATCH()
  @before(requierePermiso('actividades', (req: Request) => (req.body.activo ? 'activar' : 'anular')))
  public async actualizarEstadoActividad(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const { activo } = req.body;
      if (activo) {
        await this.actividadService.activarActividad(id, obtenerInfoAutorBitacora(req));
        res.status(200).send({ message: 'Actividad activada exitosamente' });
      } else {
        await this.actividadService.anularActividad(id, obtenerInfoAutorBitacora(req));
        res.status(200).send({ message: 'Actividad anulada exitosamente' });
      }
    } catch (error) {
      res.status(500).send('Error al actualizar el estado de la actividad');
    }
  }
  @route('/:id/historial')
  @GET()
  @before(requierePermiso('actividades', 'ver'))
  public async obtenerHistorialPrecio(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const historial = await this.actividadService.obtenerHistorialPrecio(id);
      res.status(200).send(historial);
    } catch (error) {
      res.status(500).send({ message: 'Error al obtener el historial de la actividad' });
    }
  }

  @route('/reportes/periodo')
  @GET()
  @before(requierePermiso('actividades', 'reporte-programadas'))
  public async generarReporteActividades(req: Request, res: Response) {
    try {
      const { fechaInicio, fechaFin, idCiclo } = req.query;
      const { doc, nombreArchivo } = await this.actividadesProgramadasReporte.generarReporte(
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
}
