import { GET, POST, before, route } from 'awilix-express';
import { CalificacionServiceInterface } from '../services/interfaces/calificacion.service.interface';
import { requierePermiso } from '../services/middlewares/autorizacion.middleware';

@route('/calificaciones')
export class CalificacionController {
  constructor(private calificacionService: CalificacionServiceInterface) {}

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
}
