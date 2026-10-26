import { Request, Response } from 'express';
import { GET, POST, before, route } from 'awilix-express';
import { CalificacionServiceInterface } from '../services/interfaces/calificacion.service.interface';
import { requierePermiso } from '../services/middlewares/autorizacion.middleware';
import { BoletaAlumnoReporte } from '../services/reportes/reportesAcademicos/reportesCalificaciones/boletaAlumno/boletaAlumno.reporte';
import { CalificacionesGradoReporte } from '../services/reportes/reportesAcademicos/reportesCalificaciones/calificacionesGrado/calificacionesGrado.reporte';
import { mensajeSeguro } from '../common/utils/mensajeSeguro';
import { fechaEmision } from '../common/utils/fechaEmision';
import { obtenerInfoAutorBitacora } from '../common/utils/bitacora/obtenerInfoAutorBitacora';

@route('/calificaciones')
export class CalificacionController {
  constructor(
    private calificacionService: CalificacionServiceInterface,
    private boletaAlumnoReporte: BoletaAlumnoReporte,
    private calificacionesGradoReporte: CalificacionesGradoReporte,
  ) {}

  @route('/inscripcion/:idInscripcion/bimestre/:bimestre')
  @GET()
  @before(requierePermiso('calificaciones', 'ver'))
  public async obtenerPlanillaAlumnoBimestre(req: Request, res: Response) {
    try {
      const idInscripcion = parseInt(String(req.params.idInscripcion));
      const bimestre = parseInt(String(req.params.bimestre));
      const usuarioActual = { id_empleado: req.usuario!.id_empleado, rol: req.usuario!.rol };
      const planilla = await this.calificacionService.obtenerPlanillaAlumnoBimestre(
        idInscripcion,
        bimestre,
        usuarioActual,
      );
      res.status(200).send(planilla);
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: mensajeSeguro(err) });
    }
  }

  @POST()
  @before(requierePermiso('calificaciones', 'registrar'))
  public async guardarNotas(req: Request, res: Response) {
    try {
      const { id_inscripcion, bimestre, notas } = req.body;
      const usuarioActual = { id_empleado: req.usuario!.id_empleado, rol: req.usuario!.rol };
      await this.calificacionService.guardarNotas(
        id_inscripcion,
        bimestre,
        notas,
        usuarioActual,
        obtenerInfoAutorBitacora(req),
      );
      res.status(200).send({ message: 'Notas guardadas exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: mensajeSeguro(err) });
    }
  }

  @route('/inscripcion/:idInscripcion')
  @GET()
  @before(requierePermiso('calificaciones', 'ver'))
  public async obtenerBoletaDeInscripcion(req: Request, res: Response) {
    try {
      const idInscripcion = parseInt(String(req.params.idInscripcion));
      const boleta = await this.calificacionService.obtenerBoletaDeInscripcion(idInscripcion);
      res.status(200).send(boleta);
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: mensajeSeguro(err) });
    }
  }

  @route('/mis-grados')
  @GET()
  @before(requierePermiso('calificaciones', 'ver'))
  public async obtenerMisGrados(req: Request, res: Response) {
    try {
      const usuarioActual = { id_empleado: req.usuario!.id_empleado, rol: req.usuario!.rol };
      const grados = await this.calificacionService.obtenerGradosDelUsuario(usuarioActual);
      res.status(200).send(grados);
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: mensajeSeguro(err) });
    }
  }

  @route('/grado/:idGrado/alumnos')
  @GET()
  @before(requierePermiso('calificaciones', 'ver'))
  public async obtenerAlumnosDeGrado(req: Request, res: Response) {
    try {
      const idGrado = parseInt(String(req.params.idGrado));
      const idGradoSeccion = req.query.idGradoSeccion ? parseInt(String(req.query.idGradoSeccion)) : null;
      const usuarioActual = { id_empleado: req.usuario!.id_empleado, rol: req.usuario!.rol };
      const alumnos = await this.calificacionService.obtenerAlumnosDeGrado(idGrado, usuarioActual, idGradoSeccion);
      res.status(200).send(alumnos);
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: mensajeSeguro(err) });
    }
  }

  @route('/reportes/alumnos')
  @GET()
  @before(requierePermiso('calificaciones', 'reporte-boleta'))
  public async obtenerCatalogoAlumnosReporte(req: Request, res: Response) {
    try {
      const usuarioActual = { id_empleado: req.usuario!.id_empleado, rol: req.usuario!.rol };
      const alumnos = await this.calificacionService.obtenerCatalogoAlumnosParaReporte(usuarioActual);
      res.status(200).send(alumnos);
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: mensajeSeguro(err) });
    }
  }

  @route('/reportes/boleta')
  @GET()
  @before(requierePermiso('calificaciones', 'reporte-boleta'))
  public async generarReporteBoleta(req: Request, res: Response) {
    try {
      const { idInscripcion } = req.query;
      const { doc, nombreArchivo } = await this.boletaAlumnoReporte.generarReporte(
        Number(idInscripcion),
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

  @route('/reportes/grado/bimestres')
  @GET()
  @before(requierePermiso('calificaciones', 'reporte-grado'))
  public async obtenerBimestresDisponiblesReporte(req: Request, res: Response) {
    try {
      const idGradoSeccion = parseInt(String(req.query.idGradoSeccion));
      const usuarioActual = { id_empleado: req.usuario!.id_empleado, rol: req.usuario!.rol };
      const bimestres = await this.calificacionService.obtenerBimestresDisponiblesDeGrado(
        idGradoSeccion,
        usuarioActual,
      );
      res.status(200).send(bimestres);
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: mensajeSeguro(err) });
    }
  }

  @route('/reportes/grado')
  @GET()
  @before(requierePermiso('calificaciones', 'reporte-grado'))
  public async generarReporteGrado(req: Request, res: Response) {
    try {
      const idGradoSeccion = parseInt(String(req.query.idGradoSeccion));
      const bimestre = req.query.bimestre ? Number(req.query.bimestre) : null;
      const usuarioActual = { id_empleado: req.usuario!.id_empleado, rol: req.usuario!.rol };
      const { doc, nombreArchivo } = await this.calificacionesGradoReporte.generarReporte(
        idGradoSeccion,
        bimestre,
        usuarioActual,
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
