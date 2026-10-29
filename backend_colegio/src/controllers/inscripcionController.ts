import { Request, Response } from 'express';
import { GET, PATCH, POST, before, route } from 'awilix-express';
import { InscripcionServiceInterface } from '../services/interfaces/inscripcion.service.interface';
import { requierePermiso } from '../services/middlewares/autorizacion.middleware';
import { AlumnosInscritosReporte } from '../services/reportes/reportesAcademicos/reportesInscripciones/alumnosInscritos/alumnosInscritos.reporte';
import { mensajeSeguro } from '../common/utils/mensajeSeguro';
import { fechaEmision } from '../common/utils/fechaEmision';
import { obtenerInfoAutorBitacora } from '../common/utils/bitacora/obtenerInfoAutorBitacora';

@route('/inscripciones')
export class InscripcionController {
  constructor(
    private inscripcionService: InscripcionServiceInterface,
    private alumnosInscritosReporte: AlumnosInscritosReporte,
  ) {}
  @GET()
  @before(requierePermiso('inscripciones', 'ver'))
  public async obtenerInscripciones(req: Request, res: Response) {
    try {
      const inscripciones = await this.inscripcionService.obtenerInscripciones();
      res.status(200).send(inscripciones);
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: mensajeSeguro(err) });
    }
  }
  // Ruta literal antes de "/:id" para que Express no la confunda con un id (mismo
  // criterio que /reportes/periodo en PlanillaController). Solamente se pasa el idAlumno y el ciclo se busca en el service
  @route('/validar-pago/:idAlumno')
  @GET()
  @before(requierePermiso('inscripciones', 'crear'))
  public async obtenerGradoPagado(req: Request, res: Response) {
    try {
      const gradoPagado = await this.inscripcionService.obtenerGradoPagadoDeAlumno(String(req.params.idAlumno));
      res.status(200).send(gradoPagado);
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: mensajeSeguro(err) });
    }
  }
  @POST()
  @before(requierePermiso('inscripciones', 'crear'))
  public async crearInscripcion(req: Request, res: Response) {
    try {
      const { id_alumno, id_grado_seccion, fecha_inscripcion } = req.body;
      const id = await this.inscripcionService.crearInscripcion(
        id_alumno,
        id_grado_seccion,
        fecha_inscripcion,
        obtenerInfoAutorBitacora(req),
      );
      res.status(201).send({ id_inscripcion: id, message: 'Inscripción registrada exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: mensajeSeguro(err) });
    }
  }
  @route('/:id')
  @PATCH()
  @before(requierePermiso('inscripciones', 'editar'))
  public async cambiarSeccion(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const { id_grado_seccion, motivo, fecha_traslado } = req.body;
      await this.inscripcionService.cambiarSeccion(
        id,
        id_grado_seccion,
        motivo,
        fecha_traslado,
        obtenerInfoAutorBitacora(req),
      );
      res.status(200).send({ message: 'Sección actualizada exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: mensajeSeguro(err) });
    }
  }
  @route('/:id/traslados')
  @GET()
  @before(requierePermiso('inscripciones', 'ver'))
  public async obtenerHistorialTraslados(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const traslados = await this.inscripcionService.obtenerHistorialTraslados(id);
      res.status(200).send(traslados);
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: mensajeSeguro(err) });
    }
  }
  @route('/:id/estado')
  @PATCH()
  @before(requierePermiso('inscripciones', (req: Request) => (req.body.activo ? 'activar' : 'desactivar')))
  public async actualizarEstadoInscripcion(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const { activo, motivo } = req.body;
      if (activo) {
        await this.inscripcionService.activarInscripcion(id, obtenerInfoAutorBitacora(req));
        res.status(200).send({ message: 'Inscripción activada exitosamente' });
      } else {
        await this.inscripcionService.desactivarInscripcion(id, obtenerInfoAutorBitacora(req), motivo);
        res.status(200).send({ message: 'Inscripción desactivada exitosamente' });
      }
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: mensajeSeguro(err) });
    }
  }

  @route('/reportes/alumnos')
  @GET()
  @before(requierePermiso('inscripciones', 'reporte-alumnos'))
  public async generarReporteAlumnosInscritos(req: Request, res: Response) {
    try {
      const idGrado = parseInt(String(req.query.idGrado));
      const idGradoSeccion = req.query.idGradoSeccion ? parseInt(String(req.query.idGradoSeccion)) : null;
      const { doc, nombreArchivo } = await this.alumnosInscritosReporte.generarReporte(
        idGrado,
        idGradoSeccion,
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
