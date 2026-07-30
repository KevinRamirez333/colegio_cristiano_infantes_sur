import { GET, PATCH, POST, PUT, route } from 'awilix-express';
import { AlumnoServiceInterface } from '../services/interfaces/alumno.service.interface';
import { Alumno } from '../services/repositories/domain/alumno';

@route('/alumnos')
export class AlumnoController {
  constructor(private alumnoService: AlumnoServiceInterface) {}
  @GET()
  public async obtenerAlumnos(req: any, res: any) {
    try {
      const alumnos = await this.alumnoService.obtenerAlumnos();
      res.status(200).send(alumnos);
    } catch (error) {
      res.status(500).send('Error al obtener los alumnos');
    }
  }
  @route('/:id')
  @GET()
  public async obtenerAlumnoPorId(req: any, res: any) {
    try {
      const id = req.params.id;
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
  public async crearAlumno(req: any, res: any) {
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
      } as Alumno);
      res.status(201).send({ id_alumno: id, message: 'Alumno creado exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(500).send({ message: err.message });
    }
  }
  @route('/:id')
  @PATCH()
  public async actualizarAlumno(req: any, res: any) {
    try {
      const id = req.params.id;
      const { nombre, apellido, cui, fecha_nacimiento, genero, direccion } = req.body;
      await this.alumnoService.actualizarAlumno(id, {
        nombre,
        apellido,
        cui,
        fecha_nacimiento,
        genero,
        direccion,
      } as Alumno);
      res.status(200).send({ message: 'Alumno actualizado exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(500).send({ message: err.message });
    }
  }
  @route('/:id/estado')
  @PATCH()
  public async actualizarEstadoAlumno(req: any, res: any) {
    try {
      const id = req.params.id;
      const { activo } = req.body;
      if (activo) {
        await this.alumnoService.activarAlumno(id);
        res.status(200).send({ message: 'Alumno activado exitosamente' });
      } else {
        await this.alumnoService.desactivarAlumno(id);
        res.status(200).send({ message: 'Alumno desactivado exitosamente' });
      }
    } catch (error) {
      res.status(500).send('Error al actualizar el estado del alumno');
    }
  }
  @route('/:id/encargados')
  @GET()
  public async obtenerEncargadosDeAlumno(req: any, res: any) {
    try {
      const id = req.params.id;
      const encargados = await this.alumnoService.obtenerEncargadosDeAlumno(id);
      res.status(200).send(encargados);
    } catch (error) {
      res.status(500).send('Error al obtener los encargados del alumno');
    }
  }
  @route('/:id/encargados/:idEncargado')
  @PUT()
  public async vincularEncargadoAAlumno(req: any, res: any) {
    try {
      const id = req.params.id;
      const idEncargado = parseInt(req.params.idEncargado);
      await this.alumnoService.vincularEncargadoAAlumno(id, idEncargado);
      res.status(200).send({ message: 'Encargado vinculado correctamente al alumno' });
    } catch (error) {
      const err = error as Error;
      res.status(500).send({ message: err.message });
    }
  }
  @route('/:id/encargados/:idEncargado/estado')
  @PATCH()
  public async desvincularEncargadoDeAlumno(req: any, res: any) {
    try {
      const id = req.params.id;
      const idEncargado = parseInt(req.params.idEncargado);
      await this.alumnoService.desvincularEncargadoDeAlumno(id, idEncargado);
      res.status(200).send({ message: 'Encargado desvinculado correctamente del alumno' });
    } catch (error) {
      res.status(500).send('Error al desvincular el encargado del alumno');
    }
  }
}
