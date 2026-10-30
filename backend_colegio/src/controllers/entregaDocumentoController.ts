import { Request, Response } from 'express';
import { GET, PATCH, POST, before, route } from 'awilix-express';
import { EntregaDocumentoServiceInterface } from '../services/interfaces/entregaDocumento.service.interface';
import { EntregaDocumento } from '../services/repositories/domain/entregaDocumento';
import { requierePermiso } from '../services/middlewares/autorizacion.middleware';
import { EntregaAlumnosReporte } from '../services/reportes/reportesAcademicos/reportesEntregaDocumentos/entregaAlumnos/entregaAlumnos.reporte';
import { mensajeSeguro } from '../common/utils/mensajeSeguro';
import { fechaEmision } from '../common/utils/fechaEmision';
import { obtenerInfoAutorBitacora } from '../common/utils/bitacora/obtenerInfoAutorBitacora';

@route('/entrega-documentos')
export class EntregaDocumentoController {
  constructor(
    private entregaDocumentoService: EntregaDocumentoServiceInterface,
    private entregaAlumnosReporte: EntregaAlumnosReporte,
  ) {}
  @GET()
  @before(requierePermiso('entrega-documentos', 'ver'))
  public async obtenerEntregas(req: Request, res: Response) {
    try {
      const { id_alumno, id_ciclo } = req.query;
      const entregas = await this.entregaDocumentoService.obtenerEntregas({
        id_alumno: id_alumno ? String(id_alumno) : undefined,
        id_ciclo: id_ciclo ? parseInt(String(id_ciclo)) : undefined,
      });
      res.status(200).send(entregas);
    } catch (error) {
      res.status(500).send('Error al obtener las entregas de documentos');
    }
  }
  @route('/:id')
  @GET()
  @before(requierePermiso('entrega-documentos', 'ver'))
  public async obtenerEntregaPorId(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const entrega = await this.entregaDocumentoService.obtenerEntregaPorId(id);
      if (entrega) {
        res.status(200).send(entrega);
      } else if (entrega === null) {
        res.status(404).send({ message: 'Entrega no encontrada' });
      }
    } catch (error) {
      res.status(500).send('Error al obtener la entrega de documento');
    }
  }
  @POST()
  @before(requierePermiso('entrega-documentos', 'crear'))
  public async crearEntrega(req: Request, res: Response) {
    try {
      const { id_alumno, id_tipo_documento, id_ciclo, id_empleado, id_encargado, fecha_entrega, estado } = req.body;
      const id = await this.entregaDocumentoService.crearEntrega(
        {
          id_alumno,
          id_tipo_documento,
          id_ciclo,
          id_empleado,
          id_encargado,
          fecha_entrega,
          estado,
        } as EntregaDocumento,
        obtenerInfoAutorBitacora(req),
      );
      res.status(201).send({ id_entrega: id, message: 'Entrega de documento creada exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: mensajeSeguro(err) });
    }
  }
  @route('/:id')
  @PATCH()
  @before(requierePermiso('entrega-documentos', 'editar'))
  public async editarEntrega(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const { estado, fecha_entrega } = req.body;
      await this.entregaDocumentoService.editarEntrega(
        id,
        { estado, fecha_entrega } as EntregaDocumento,
        obtenerInfoAutorBitacora(req),
      );
      res.status(200).send({ message: 'Entrega de documento actualizada exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: mensajeSeguro(err) });
    }
  }
  @route('/:id/anular')
  @PATCH()
  @before(requierePermiso('entrega-documentos', 'anular'))
  public async anularEntrega(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const { motivo } = req.body;
      await this.entregaDocumentoService.anularEntrega(id, obtenerInfoAutorBitacora(req), motivo);
      res.status(200).send({ message: 'Entrega anulada exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: mensajeSeguro(err) });
    }
  }
  @route('/:id/historial-anulacion')
  @GET()
  @before(requierePermiso('entrega-documentos', 'ver'))
  public async obtenerHistorialAnulacion(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const historial = await this.entregaDocumentoService.obtenerHistorialAnulacion(id);
      res.status(200).send(historial);
    } catch (error) {
      res.status(400).send({ message: mensajeSeguro(error, 'Error al obtener el motivo de anulación') });
    }
  }

  @route('/reportes/periodo')
  @GET()
  @before(requierePermiso('entrega-documentos', 'reporte-entrega'))
  public async generarReporteEntrega(req: Request, res: Response) {
    try {
      const { fechaInicio, fechaFin, idCiclo } = req.query;
      const { doc, nombreArchivo } = await this.entregaAlumnosReporte.generarReporte(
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
