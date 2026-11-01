import { Request, Response } from 'express';
import { GET, PATCH, POST, PUT, before, route } from 'awilix-express';
import { AlumnoServiceInterface } from '../services/interfaces/alumno.service.interface';
import { Alumno } from '../services/repositories/domain/alumno';
import { requierePermiso } from '../services/middlewares/autorizacion.middleware';
import { mensajeSeguro } from '../common/utils/mensajeSeguro';
import { obtenerInfoAutorBitacora } from '../common/utils/bitacora/obtenerInfoAutorBitacora';

@route('/alumnos')
export class AlumnoController {
  constructor(private alumnoService: AlumnoServiceInterface) {}
  @GET()
  @before(requierePermiso('alumnos', 'ver'))
  public async obtenerAlumnos(req: Request, res: Response) {
    try {
      const alumnos = await this.alumnoService.obtenerAlumnos();
      res.status(200).send(alumnos);
    } catch (error) {
      res.status(500).send('Error al obtener los alumnos');
    }
  }
  // Ruta literal antes de "/:id" para que Express no la confunda con un id.
  // La usan los buscadores de inscripciones, pagos (inscripciones/mensualidades/libros),
  // suspensiones, encargados y entrega/recepción de documentos: cada par es la acción
  // concreta que ya gatea ese catálogo en el frontend (normalmente "crear", porque el
  // catálogo solo alimenta el modal de creación, no el listado principal), basta con
  // tener cualquiera de ellos, no hace falta el de alumnos.
  @route('/selector')
  @GET()
  @before(
    requierePermiso(
      ['inscripciones', 'ver'],
      ['Pago-Inscripciones', 'crear'],
      ['Pago-Mensualidades', 'crear'],
      ['Pago-Mensualidades', 'Reporte-Solvencia'],
      ['Pago-Libros', 'crear'],
      ['suspensiones', 'crear'],
      ['encargados', 'gestionar-alumnos'],
      ['entrega-documentos', 'crear'],
      ['recepcion-de-documentos', 'crear'],
    ),
  )
  public async obtenerAlumnosSelector(req: Request, res: Response) {
    try {
      const alumnos = await this.alumnoService.obtenerAlumnosSelector();
      res.status(200).send(alumnos);
    } catch (error) {
      res.status(500).send('Error al obtener los alumnos');
    }
  }
  @route('/:id')
  @GET()
  @before(requierePermiso('alumnos', 'ver'))
  public async obtenerAlumnoPorId(req: Request, res: Response) {
    try {
      const id = String(req.params.id);
      const alumno = await this.alumnoService.obtenerAlumnoPorId(id);
      if (alumno) {
        res.status(200).send(alumno);
      } else if (alumno === null) {
        res.status(404).send({ message: 'Alumno no encontrado' });
      }
    } catch (error) {
      res.status(500).send('Error al obtener el alumno');
    }
  }
  @POST()
  @before(requierePermiso('alumnos', 'crear'))
  public async crearAlumno(req: Request, res: Response) {
    try {
      const { id_alumno, nombre, apellido, cui, fecha_nacimiento, genero, direccion } = req.body;
      const id = await this.alumnoService.crearAlumno({
        id_alumno,
        nombre,
        apellido,
        cui,
        fecha_nacimiento,
        genero,
        direccion,
      } as Alumno, obtenerInfoAutorBitacora(req));
      res.status(201).send({ id_alumno: id, message: 'Alumno creado exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: mensajeSeguro(err) });
    }
  }
  @route('/:id')
  @PATCH()
  @before(requierePermiso('alumnos', 'editar'))
  public async actualizarAlumno(req: Request, res: Response) {
    try {
      const id = String(req.params.id);
      const { nombre, apellido, cui, fecha_nacimiento, genero, direccion } = req.body;
      await this.alumnoService.actualizarAlumno(id, {
        nombre,
        apellido,
        cui,
        fecha_nacimiento,
        genero,
        direccion,
      } as Alumno, obtenerInfoAutorBitacora(req));
      res.status(200).send({ message: 'Alumno actualizado exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: mensajeSeguro(err) });
    }
  }
  @route('/:id/estado')
  @PATCH()
  @before(requierePermiso('alumnos', (req: Request) => (req.body.activo ? 'activar' : 'desactivar')))
  public async actualizarEstadoAlumno(req: Request, res: Response) {
    try {
      const id = String(req.params.id);
      const { activo, motivo } = req.body;
      if (activo) {
        const resultado = await this.alumnoService.activarAlumno(id, obtenerInfoAutorBitacora(req), motivo);
        res.status(200).send({ message: 'Alumno activado exitosamente', ...resultado });
      } else {
        await this.alumnoService.desactivarAlumno(id, obtenerInfoAutorBitacora(req), motivo);
        res.status(200).send({ message: 'Alumno desactivado exitosamente' });
      }
    } catch (error) {
      res.status(400).send({ message: mensajeSeguro(error, 'Error al actualizar el estado del alumno') });
    }
  }
  @route('/:id/encargados')
  @GET()
  @before(requierePermiso('alumnos', 'gestionar-encargados'))
  public async obtenerEncargadosDeAlumno(req: Request, res: Response) {
    try {
      const id = String(req.params.id);
      const encargados = await this.alumnoService.obtenerEncargadosDeAlumno(id);
      res.status(200).send(encargados);
    } catch (error) {
      res.status(500).send('Error al obtener los encargados del alumno');
    }
  }
  @route('/:id/encargados/:idEncargado')
  @PUT()
  @before(requierePermiso('alumnos', 'gestionar-encargados'))
  public async vincularEncargadoAAlumno(req: Request, res: Response) {
    try {
      const id = String(req.params.id);
      const idEncargado = parseInt(String(req.params.idEncargado));
      await this.alumnoService.vincularEncargadoAAlumno(id, idEncargado, obtenerInfoAutorBitacora(req));
      res.status(200).send({ message: 'Encargado vinculado correctamente al alumno' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: mensajeSeguro(err) });
    }
  }
  @route('/:id/encargados/:idEncargado/estado')
  @PATCH()
  @before(requierePermiso('alumnos', 'gestionar-encargados'))
  public async desvincularEncargadoDeAlumno(req: Request, res: Response) {
    try {
      const id = String(req.params.id);
      const idEncargado = parseInt(String(req.params.idEncargado));
      await this.alumnoService.desvincularEncargadoDeAlumno(
        id,
        idEncargado,
        obtenerInfoAutorBitacora(req),
        req.body.motivo,
      );
      res.status(200).send({ message: 'Encargado desvinculado correctamente del alumno' });
    } catch (error) {
      res.status(400).send({ message: mensajeSeguro(error, 'Error al desvincular el encargado del alumno') });
    }
  }
}
