import { Request, Response } from 'express';
import { GET, PATCH, POST, PUT, before, route } from 'awilix-express';
import { GradoServiceInterface } from '../services/interfaces/grado.service.interface';
import { Grado } from '../services/repositories/domain/grado';
import { requierePermiso } from '../services/middlewares/autorizacion.middleware';
import { mensajeSeguro } from '../common/utils/mensajeSeguro';
import { obtenerInfoAutorBitacora } from '../common/utils/bitacora/obtenerInfoAutorBitacora';

@route('/grados')
export class GradoController {
  constructor(private gradoService: GradoServiceInterface) {}
  @GET()
  @before(requierePermiso('grados', 'ver'))
  public async obtenerGrados(req: Request, res: Response) {
    try {
      const grados = await this.gradoService.obtenerGrados();
      res.status(200).send(grados);
    } catch (error) {
      res.status(500).send('Error al obtener los grados');
    }
  }
  // Ruta literal antes de "/:id" para que Express no la confunda con un id. La usan los
  // buscadores de libros, paquetes de libros, precios de inscripción, pagos (mensualidad/
  // inscripciones), inscripciones, catedráticos, secciones-de-grados, encargados,
  // horarios y materias: cada par es la acción concreta que ya gatea esa pantalla o modal
  // en el frontend (no siempre "ver": varias solo cargan este catálogo para su modal de
  // creación o de reporte), basta con tener cualquiera de ellos, no hace falta el de grados.
  @route('/selector')
  @GET()
  @before(
    requierePermiso(
      ['grados', 'ver'],
      ['libros', 'gestionar-grados'],
      ['paquetes', 'ver'],
      ['Precios-Inscripcion', 'ver'],
      ['Pago-Mensualidades', 'crear'],
      ['Control-Mensualidades', 'ver'],
      ['Pago-Inscripciones', 'crear'],
      ['inscripciones', 'reporte-alumnos'],
      ['asignaciones-docente', 'crear'],
      ['Asignacion-Secciones', 'ver'],
      ['encargados', 'reporte-contactos'],
      ['horarios', 'reporte-horarios'],
      ['materias', 'reporte-disponibles'],
    ),
  )
  public async obtenerGradosSelector(req: Request, res: Response) {
    try {
      const grados = await this.gradoService.obtenerGradosSelector();
      res.status(200).send(grados);
    } catch (error) {
      res.status(500).send('Error al obtener los grados');
    }
  }
  @route('/:id')
  @GET()
  @before(requierePermiso('grados', 'ver'))
  public async obtenerGradoPorId(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const grado = await this.gradoService.obtenerGradoPorId(id);
      if (grado) {
        res.status(200).send(grado);
      } else if (grado === null) {
        res.status(404).send({ message: 'Grado no encontrado' });
      }
    } catch (error) {
      res.status(500).send('Error al obtener el grado');
    }
  }
  @POST()
  @before(requierePermiso('grados', 'crear'))
  public async crearGrado(req: Request, res: Response) {
    try {
      const { id_nivel, nombre } = req.body;
      const id = await this.gradoService.crearGrado({ id_nivel, nombre } as Grado, obtenerInfoAutorBitacora(req));
      res.status(201).send({ id_grado: id, message: 'Grado creado exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: mensajeSeguro(err) });
    }
  }
  @route('/:id')
  @PATCH()
  @before(requierePermiso('grados', 'editar'))
  public async actualizarGrado(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const { id_nivel, nombre } = req.body;
      await this.gradoService.actualizarGrado(id, { id_nivel, nombre } as Grado, obtenerInfoAutorBitacora(req));
      res.status(200).send({ message: 'Grado actualizado exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: mensajeSeguro(err) });
    }
  }
  @route('/:id/estado')
  @PATCH()
  @before(requierePermiso('grados', (req: Request) => (req.body.activo ? 'activar' : 'desactivar')))
  public async actualizarEstadoGrado(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const { activo, motivo } = req.body;
      if (activo) {
        await this.gradoService.activarGrado(id, obtenerInfoAutorBitacora(req));
        res.status(200).send({ message: 'Grado activado exitosamente' });
      } else {
        await this.gradoService.desactivarGrado(id, obtenerInfoAutorBitacora(req), motivo);
        res.status(200).send({ message: 'Grado desactivado exitosamente' });
      }
    } catch (error) {
      res.status(400).send({ message: mensajeSeguro(error, 'Error al actualizar el estado del grado') });
    }
  }
  // Ruta literal, no de selector, pero con el mismo motivo: la usan pago-libros (al
  // registrar un pago) y paquetes de libros (al gestionar los libros de un paquete)
  // para listar los libros del grado; basta con cualquiera de esos permisos, no hace
  // falta el de grados.
  @route('/:id/libros')
  @GET()
  @before(requierePermiso(['grados', 'ver'], ['Pago-Libros', 'crear'], ['paquetes', 'gestionar-libros']))
  public async obtenerLibrosDeGrado(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const libros = await this.gradoService.obtenerLibrosDeGrado(id);
      res.status(200).send(libros);
    } catch (error) {
      res.status(500).send('Error al obtener los libros del grado');
    }
  }
  // La usan la gestión de grados (botón "gestionar materias") y la asignación de
  // materias por catedrático: basta con cualquiera de esos permisos, no hace falta
  // el de grados/ver.
  @route('/:id/materias')
  @GET()
  @before(requierePermiso(['grados', 'gestionar-materias'], ['asignaciones-docente', 'crear']))
  public async obtenerMateriasDeGrado(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const materias = await this.gradoService.obtenerMateriasDeGrado(id);
      res.status(200).send(materias);
    } catch (error) {
      res.status(500).send('Error al obtener las materias del grado');
    }
  }
  @route('/:id/materias/:idMateria')
  @PUT()
  @before(requierePermiso('grados', 'gestionar-materias'))
  public async asignarMateriaAGrado(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const idMateria = parseInt(String(req.params.idMateria));
      await this.gradoService.asignarMateriaAGrado(id, idMateria, obtenerInfoAutorBitacora(req));
      res.status(200).send({ message: 'Materia asignada correctamente al grado' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: mensajeSeguro(err) });
    }
  }
  @route('/:id/materias/:idMateria/estado')
  @PATCH()
  @before(requierePermiso('grados', 'gestionar-materias'))
  public async desactivarMateriaDeGrado(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const idMateria = parseInt(String(req.params.idMateria));
      await this.gradoService.desactivarMateriaDeGrado(id, idMateria, obtenerInfoAutorBitacora(req));
      res.status(200).send({ message: 'Materia desactivada correctamente del grado' });
    } catch (error) {
      res.status(500).send({ message: mensajeSeguro(error, 'Error al desactivar la materia del grado') });
    }
  }
}
