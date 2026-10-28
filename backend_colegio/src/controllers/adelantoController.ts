import { Request, Response } from 'express';
import { GET, PATCH, POST, before, route } from 'awilix-express';
import { AdelantoServiceInterface } from '../services/interfaces/adelanto.service.interface';
import { Adelanto } from '../services/repositories/domain/adelanto';
import { requierePermiso } from '../services/middlewares/autorizacion.middleware';
import { mensajeSeguro } from '../common/utils/mensajeSeguro';
import { AdelantosReporte } from '../services/reportes/reportesFinancieros/reportesAdelantos/adelantos/adelantos.reporte';
import { fechaEmision } from '../common/utils/fechaEmision';
import { obtenerInfoAutorBitacora } from '../common/utils/bitacora/obtenerInfoAutorBitacora';

@route('/adelantos')
export class AdelantoController {
  constructor(
    private adelantoService: AdelantoServiceInterface,
    private adelantosReporte: AdelantosReporte,
  ) {}
  @GET()
  @before(requierePermiso('adelantos', 'ver'))
  public async obtenerAdelantos(req: Request, res: Response) {
    try {
      const adelantos = await this.adelantoService.obtenerAdelantos();
      res.status(200).send(adelantos);
    } catch (error) {
      res.status(500).send('Error al obtener los adelantos');
    }
  }
  // Ruta literal antes de "/:id" para que Express no la confunda con un id.
  @route('/reportes/periodo')
  @GET()
  @before(requierePermiso('adelantos', 'Reporte-Adelantos'))
  public async generarReporte(req: Request, res: Response) {
    try {
      const { fechaInicio, fechaFin, idCiclo } = req.query;
      const { doc, nombreArchivo } = await this.adelantosReporte.generarReporte(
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
  @before(requierePermiso('adelantos', 'ver'))
  public async obtenerAdelantoPorId(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const adelanto = await this.adelantoService.obtenerAdelantoPorId(id);
      if (adelanto) {
        res.status(200).send(adelanto);
      } else if (adelanto === null) {
        res.status(404).send({ message: 'Adelanto no encontrado' });
      }
    } catch (error) {
      res.status(500).send('Error al obtener el adelanto');
    }
  }
  @POST()
  @before(requierePermiso('adelantos', 'crear'))
  public async crearAdelanto(req: Request, res: Response) {
    try {
      const { id_empleado, monto_total, fecha, motivo, motivo_bitacora } = req.body;
      const id = await this.adelantoService.crearAdelanto(
        {
          id_empleado,
          monto_total,
          fecha,
          motivo,
        } as Adelanto,
        obtenerInfoAutorBitacora(req),
        motivo_bitacora,
      );
      res.status(201).send({ id_adelanto: id, message: 'Adelanto creado exitosamente' });
    } catch (error: any) {
      res.status(400).send({ message: mensajeSeguro(error, 'Error al crear el adelanto') });
    }
  }
  @route('/:id')
  @PATCH()
  @before(requierePermiso('adelantos', 'editar'))
  public async actualizarAdelanto(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      // El empleado y la fecha no se editan: si llegan en la petición se ignoran.
      const { monto_total, motivo, motivo_bitacora } = req.body;
      await this.adelantoService.actualizarAdelanto(
        id,
        { monto_total, motivo },
        obtenerInfoAutorBitacora(req),
        motivo_bitacora,
      );
      res.status(200).send({ message: 'Adelanto actualizado exitosamente' });
    } catch (error: any) {
      res.status(400).send({ message: mensajeSeguro(error, 'Error al actualizar el adelanto') });
    }
  }
  @route('/:id/estado')
  @PATCH()
  @before(requierePermiso('adelantos', 'anular'))
  public async actualizarEstadoAdelanto(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const { activo, motivo } = req.body;
      if (activo) {
        res.status(400).send({ message: 'Un adelanto anulado no se puede reactivar' });
        return;
      }
      await this.adelantoService.anularAdelanto(id, obtenerInfoAutorBitacora(req), motivo);
      res.status(200).send({ message: 'Adelanto anulado exitosamente' });
    } catch (error: any) {
      res.status(400).send({ message: mensajeSeguro(error, 'Error al anular el adelanto') });
    }
  }
  @route('/:id/historial-anulacion')
  @GET()
  @before(requierePermiso('adelantos', 'ver'))
  public async obtenerHistorialAnulacion(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const historial = await this.adelantoService.obtenerHistorialAnulacion(id);
      res.status(200).send(historial);
    } catch (error: any) {
      res.status(400).send({ message: mensajeSeguro(error, 'Error al obtener el historial de anulación') });
    }
  }
}
