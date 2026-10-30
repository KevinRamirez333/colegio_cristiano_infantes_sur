import { Request, Response } from 'express';
import { GET, PATCH, POST, before, route } from 'awilix-express';
import { RecepcionDocumentoServiceInterface } from '../services/interfaces/recepcionDocumento.service.interface';
import { RecepcionDocumento } from '../services/repositories/domain/recepcionDocumento';
import { requierePermiso } from '../services/middlewares/autorizacion.middleware';
import { DocumentacionAlumnosReporte } from '../services/reportes/reportesAcademicos/reportesRecepcionDocumentos/documentacionAlumnos/documentacionAlumnos.reporte';
import { mensajeSeguro } from '../common/utils/mensajeSeguro';
import { fechaEmision } from '../common/utils/fechaEmision';
import { obtenerInfoAutorBitacora } from '../common/utils/bitacora/obtenerInfoAutorBitacora';

@route('/recepcion-documentos')
export class RecepcionDocumentoController {
  constructor(
    private recepcionDocumentoService: RecepcionDocumentoServiceInterface,
    private documentacionAlumnosReporte: DocumentacionAlumnosReporte,
  ) {}
  @GET()
  @before(requierePermiso('recepcion-de-documentos', 'ver'))
  public async obtenerRecepciones(req: Request, res: Response) {
    try {
      const { id_alumno, id_ciclo } = req.query;
      const recepciones = await this.recepcionDocumentoService.obtenerRecepciones({
        id_alumno: id_alumno ? String(id_alumno) : undefined,
        id_ciclo: id_ciclo ? parseInt(String(id_ciclo)) : undefined,
      });
      res.status(200).send(recepciones);
    } catch (error) {
      res.status(500).send('Error al obtener las recepciones de documentos');
    }
  }
  @route('/:id')
  @GET()
  @before(requierePermiso('recepcion-de-documentos', 'ver'))
  public async obtenerRecepcionPorId(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const recepcion = await this.recepcionDocumentoService.obtenerRecepcionPorId(id);
      if (recepcion) {
        res.status(200).send(recepcion);
      } else if (recepcion === null) {
        res.status(404).send({ message: 'Recepción no encontrada' });
      }
    } catch (error) {
      res.status(500).send('Error al obtener la recepción de documento');
    }
  }
  @POST()
  @before(requierePermiso('recepcion-de-documentos', 'crear'))
  public async crearRecepcion(req: Request, res: Response) {
    try {
      const { id_alumno, id_tipo_documento, id_ciclo, id_encargado, fecha_recepcion, estado } = req.body;
      const id = await this.recepcionDocumentoService.crearRecepcion(
        {
          id_alumno,
          id_tipo_documento,
          id_ciclo,
          id_encargado,
          fecha_recepcion,
          estado,
        } as RecepcionDocumento,
        obtenerInfoAutorBitacora(req),
      );
      res.status(201).send({ id_recepcion: id, message: 'Recepción de documento creada exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: mensajeSeguro(err) });
    }
  }
  @route('/:id')
  @PATCH()
  @before(requierePermiso('recepcion-de-documentos', 'editar'))
  public async editarRecepcion(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const { estado, fecha_recepcion } = req.body;
      await this.recepcionDocumentoService.editarRecepcion(
        id,
        { estado, fecha_recepcion } as RecepcionDocumento,
        obtenerInfoAutorBitacora(req),
      );
      res.status(200).send({ message: 'Recepción de documento actualizada exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: mensajeSeguro(err) });
    }
  }
  @route('/:id/anular')
  @PATCH()
  @before(requierePermiso('recepcion-de-documentos', 'anular'))
  public async anularRecepcion(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const { motivo } = req.body;
      await this.recepcionDocumentoService.anularRecepcion(id, obtenerInfoAutorBitacora(req), motivo);
      res.status(200).send({ message: 'Recepción anulada exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: mensajeSeguro(err) });
    }
  }
  @route('/:id/historial-anulacion')
  @GET()
  @before(requierePermiso('recepcion-de-documentos', 'ver'))
  public async obtenerHistorialAnulacion(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const historial = await this.recepcionDocumentoService.obtenerHistorialAnulacion(id);
      res.status(200).send(historial);
    } catch (error) {
      res.status(400).send({ message: mensajeSeguro(error, 'Error al obtener el motivo de anulación') });
    }
  }

  @route('/reportes/periodo')
  @GET()
  @before(requierePermiso('recepcion-de-documentos', 'reporte-documentacion'))
  public async generarReporteDocumentacion(req: Request, res: Response) {
    try {
      const { fechaInicio, fechaFin, idCiclo } = req.query;
      const { doc, nombreArchivo } = await this.documentacionAlumnosReporte.generarReporte(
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
