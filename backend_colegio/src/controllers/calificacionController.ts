import { GET, POST, before, route } from 'awilix-express';
import { CalificacionServiceInterface } from '../services/interfaces/calificacion.service.interface';
import { requierePermiso } from '../services/middlewares/autorizacion.middleware';
import { BoletaAlumnoReporte } from '../services/reportes/reportesAcademicos/reportesCalificaciones/boletaAlumno/boletaAlumno.reporte';
import { CalificacionesGradoReporte } from '../services/reportes/reportesAcademicos/reportesCalificaciones/calificacionesGrado/calificacionesGrado.reporte';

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
  public async obtenerPlanillaAlumnoBimestre(req: any, res: any) {
    try {
      const idInscripcion = parseInt(req.params.idInscripcion);
      const bimestre = parseInt(req.params.bimestre);
      const usuarioActual = { id_empleado: req.usuario.id_empleado, rol: req.usuario.rol };
      const planilla = await this.calificacionService.obtenerPlanillaAlumnoBimestre(
        idInscripcion,
        bimestre,
        usuarioActual,
      );
      res.status(200).send(planilla);
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: err.message });
    }
  }

  @POST()
  @before(requierePermiso('calificaciones', 'registrar'))
  public async guardarNotas(req: any, res: any) {
    try {
      const { id_inscripcion, bimestre, notas } = req.body;
      const usuarioActual = { id_empleado: req.usuario.id_empleado, rol: req.usuario.rol };
      await this.calificacionService.guardarNotas(id_inscripcion, bimestre, notas, usuarioActual);
      res.status(200).send({ message: 'Notas guardadas exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: err.message });
    }
  }

  @route('/inscripcion/:idInscripcion')
  @GET()
  @before(requierePermiso('calificaciones', 'ver'))
  public async obtenerBoletaDeInscripcion(req: any, res: any) {
    try {
      const idInscripcion = parseInt(req.params.idInscripcion);
      const boleta = await this.calificacionService.obtenerBoletaDeInscripcion(idInscripcion);
      res.status(200).send(boleta);
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: err.message });
    }
  }

  @route('/mis-grados')
  @GET()
  @before(requierePermiso('calificaciones', 'ver'))
  public async obtenerMisGrados(req: any, res: any) {
    try {
      const usuarioActual = { id_empleado: req.usuario.id_empleado, rol: req.usuario.rol };
      const grados = await this.calificacionService.obtenerGradosDelUsuario(usuarioActual);
      res.status(200).send(grados);
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: err.message });
    }
  }

  @route('/grado/:idGrado/alumnos')
  @GET()
  @before(requierePermiso('calificaciones', 'ver'))
  public async obtenerAlumnosDeGrado(req: any, res: any) {
    try {
      const idGrado = parseInt(req.params.idGrado);
      const idSeccion = req.query.idSeccion ? parseInt(req.query.idSeccion) : null;
      const usuarioActual = { id_empleado: req.usuario.id_empleado, rol: req.usuario.rol };
      const alumnos = await this.calificacionService.obtenerAlumnosDeGrado(idGrado, usuarioActual, idSeccion);
      res.status(200).send(alumnos);
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: err.message });
    }
  }

  @route('/reportes/alumnos')
  @GET()
  @before(requierePermiso('calificaciones', 'reporte-boleta'))
  public async obtenerCatalogoAlumnosReporte(req: any, res: any) {
    try {
      const usuarioActual = { id_empleado: req.usuario.id_empleado, rol: req.usuario.rol };
      const alumnos = await this.calificacionService.obtenerCatalogoAlumnosParaReporte(usuarioActual);
      res.status(200).send(alumnos);
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: err.message });
    }
  }

  @route('/reportes/boleta')
  @GET()
  @before(requierePermiso('calificaciones', 'reporte-boleta'))
  public async generarReporteBoleta(req: any, res: any) {
    try {
      const { idInscripcion, fechaGeneracion } = req.query;
      const { doc, nombreArchivo } = await this.boletaAlumnoReporte.generarReporte(
        Number(idInscripcion),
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

  @route('/reportes/grado/bimestres')
  @GET()
  @before(requierePermiso('calificaciones', 'reporte-grado'))
  public async obtenerBimestresDisponiblesReporte(req: any, res: any) {
    try {
      const idGrado = parseInt(req.query.idGrado);
      const idSeccion = parseInt(req.query.idSeccion);
      const usuarioActual = { id_empleado: req.usuario.id_empleado, rol: req.usuario.rol };
      const bimestres = await this.calificacionService.obtenerBimestresDisponiblesDeGrado(
        idGrado,
        idSeccion,
        usuarioActual,
      );
      res.status(200).send(bimestres);
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: err.message });
    }
  }

  @route('/reportes/grado')
  @GET()
  @before(requierePermiso('calificaciones', 'reporte-grado'))
  public async generarReporteGrado(req: any, res: any) {
    try {
      const idGrado = parseInt(req.query.idGrado);
      const idSeccion = parseInt(req.query.idSeccion);
      const bimestre = req.query.bimestre ? Number(req.query.bimestre) : null;
      const { fechaGeneracion } = req.query;
      const usuarioActual = { id_empleado: req.usuario.id_empleado, rol: req.usuario.rol };
      const { doc, nombreArchivo } = await this.calificacionesGradoReporte.generarReporte(
        idGrado,
        idSeccion,
        bimestre,
        usuarioActual,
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
