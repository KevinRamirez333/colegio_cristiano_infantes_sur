import { Request, Response } from 'express';
import { GET, PATCH, POST, before, route } from 'awilix-express';
import { GradoSeccionServiceInterface } from '../services/interfaces/gradoSeccion.service.interface';
import { GradoSeccion } from '../services/repositories/domain/gradoSeccion';
import { requierePermiso } from '../services/middlewares/autorizacion.middleware';
import { mensajeSeguro } from '../common/utils/mensajeSeguro';
import { obtenerInfoAutorBitacora } from '../common/utils/bitacora/obtenerInfoAutorBitacora';

@route('/asignacion-secciones')
export class GradoSeccionController {
  constructor(private gradoSeccionService: GradoSeccionServiceInterface) {}

  // Cada par es la acción concreta que ya gatea este catálogo en el frontend (no siempre
  // "ver": varias pantallas solo lo cargan para su modal de creación o de reporte); basta
  // con tener cualquiera de ellas, no hace falta el permiso de Asignacion-Secciones.
  @GET()
  @before(
    requierePermiso(
      ['Asignacion-Secciones', 'ver'],
      ['inscripciones', 'ver'],
      ['inscripciones', 'reporte-alumnos'],
      ['asignaciones-docente', 'crear'],
      ['encargados', 'reporte-contactos'],
      ['Control-Mensualidades', 'ver'],
      ['horarios', 'reporte-horarios'],
      ['calificaciones', 'ver'],
      ['calificaciones', 'reporte-grado'],
    ),
  )
  public async obtenerPorCiclo(req: Request, res: Response) {
    try {
      const idCiclo = parseInt(String(req.query.id_ciclo));
      if (!idCiclo) {
        res.status(400).send({ message: 'El id_ciclo es requerido' });
        return;
      }
      const filas = await this.gradoSeccionService.obtenerPorCiclo(idCiclo);
      res.status(200).send(filas);
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: mensajeSeguro(err) });
    }
  }

  @route('/:id/alumnos')
  @GET()
  @before(requierePermiso('Asignacion-Secciones', 'ver'))
  public async obtenerAlumnosDeSeccion(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const alumnos = await this.gradoSeccionService.obtenerAlumnosDeSeccion(id);
      res.status(200).send(alumnos);
    } catch (error) {
      res.status(400).send({ message: mensajeSeguro(error, 'Error al obtener los alumnos de la sección') });
    }
  }

  @POST()
  @before(requierePermiso('Asignacion-Secciones', 'crear'))
  public async crear(req: Request, res: Response) {
    try {
      const { id_grado, id_seccion, id_ciclo, capacidad } = req.body;
      const id = await this.gradoSeccionService.crear(
        {
          id_grado,
          id_seccion,
          id_ciclo,
          capacidad: Number(capacidad),
        } as GradoSeccion,
        obtenerInfoAutorBitacora(req),
      );
      res.status(201).send({ id_grado_seccion: id, message: 'Sección vinculada correctamente al grado' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: mensajeSeguro(err) });
    }
  }

  @route('/:id/capacidad')
  @PATCH()
  @before(requierePermiso('Asignacion-Secciones', 'editar'))
  public async actualizarCapacidad(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const { capacidad, motivo } = req.body;
      await this.gradoSeccionService.actualizarCapacidad(
        id,
        Number(capacidad),
        obtenerInfoAutorBitacora(req),
        motivo,
      );
      res.status(200).send({ message: 'Capacidad actualizada exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: mensajeSeguro(err) });
    }
  }

  @route('/:id/estado')
  @PATCH()
  @before(requierePermiso('Asignacion-Secciones', (req: Request) => (req.body.activo ? 'activar' : 'desactivar')))
  public async actualizarEstado(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const { activo, motivo } = req.body;
      if (activo) {
        await this.gradoSeccionService.activar(id, obtenerInfoAutorBitacora(req));
        res.status(200).send({ message: 'Sección activada exitosamente' });
      } else {
        await this.gradoSeccionService.desactivar(id, obtenerInfoAutorBitacora(req), motivo);
        res.status(200).send({ message: 'Sección desactivada exitosamente' });
      }
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: mensajeSeguro(err) });
    }
  }
}
