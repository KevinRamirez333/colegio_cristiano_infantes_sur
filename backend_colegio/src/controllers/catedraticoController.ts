import { Request, Response } from 'express';
import { GET, PATCH, POST, before, route } from 'awilix-express';
import { CatedraticoServiceInterface } from '../services/interfaces/catedratico.service.interface';
import { requierePermiso } from '../services/middlewares/autorizacion.middleware';
import { mensajeSeguro } from '../common/utils/mensajeSeguro';
import { obtenerInfoAutorBitacora } from '../common/utils/bitacora/obtenerInfoAutorBitacora';

@route('/catedraticos')
export class CatedraticoController {
  constructor(private catedraticoService: CatedraticoServiceInterface) {}
  @GET()
  @before(requierePermiso('catedraticos', 'ver'))
  public async obtenerCatedraticos(req: Request, res: Response) {
    try {
      const catedraticos = await this.catedraticoService.obtenerCatedraticos();
      res.status(200).send(catedraticos);
    } catch (error) {
      res.status(500).send('Error al obtener los catedráticos');
    }
  }
  // Ruta literal antes de "/:idEmpleado" para que Express no la confunda con un id.
  // La usan los buscadores de horarios, reporte de horarios y recepción: basta con tener
  // permiso en cualquiera de esas pantallas, no hace falta el de catedráticos.
  @route('/selector')
  @GET()
  @before(requierePermiso(['horarios', 'reporte-horarios'], ['recepcion', 'gestionar-catedraticos']))
  public async obtenerCatedraticosSelector(req: Request, res: Response) {
    try {
      const catedraticos = await this.catedraticoService.obtenerCatedraticosSelector();
      res.status(200).send(catedraticos);
    } catch (error) {
      res.status(500).send('Error al obtener los catedráticos');
    }
  }
  @route('/:idEmpleado')
  @GET()
  @before(requierePermiso('catedraticos', 'ver'))
  public async obtenerCatedraticoPorEmpleado(req: Request, res: Response) {
    try {
      const idEmpleado = parseInt(String(req.params.idEmpleado));
      const catedratico = await this.catedraticoService.obtenerCatedraticoPorEmpleado(idEmpleado);
      if (catedratico) {
        res.status(200).send(catedratico);
      } else if (catedratico === null) {
        res.status(404).send({ message: 'Catedrático no encontrado' });
      }
    } catch (error) {
      res.status(500).send('Error al obtener el catedrático');
    }
  }
  @route('/:idEmpleado/estado')
  @PATCH()
  @before(requierePermiso('catedraticos', (req: Request) => (req.body.activo ? 'activar' : 'desactivar')))
  public async actualizarEstadoCatedratico(req: Request, res: Response) {
    try {
      const idEmpleado = parseInt(String(req.params.idEmpleado));
      const { activo } = req.body;
      if (activo) {
        await this.catedraticoService.marcarCatedratico(idEmpleado, obtenerInfoAutorBitacora(req));
        res.status(200).send({ message: 'Catedrático marcado exitosamente' });
      } else {
        await this.catedraticoService.desmarcarCatedratico(idEmpleado, obtenerInfoAutorBitacora(req));
        res.status(200).send({ message: 'Catedrático desmarcado exitosamente' });
      }
    } catch (error) {
      res.status(500).send({ message: mensajeSeguro(error, 'Error al actualizar el estado del catedrático') });
    }
  }
  @route('/:idEmpleado/asignaciones')
  @GET()
  @before(requierePermiso('asignaciones-docente', 'ver'))
  public async obtenerAsignaciones(req: Request, res: Response) {
    try {
      const idEmpleado = parseInt(String(req.params.idEmpleado));
      const asignaciones = await this.catedraticoService.obtenerAsignacionesDelCatedratico(idEmpleado);
      res.status(200).send(asignaciones);
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: mensajeSeguro(err) });
    }
  }
  @route('/:idEmpleado/asignaciones/grado')
  @POST()
  @before(requierePermiso('asignaciones-docente', 'crear'))
  public async asignarGradoCompleto(req: Request, res: Response) {
    try {
      const idEmpleado = parseInt(String(req.params.idEmpleado));
      const { id_grado_seccion } = req.body;
      const resultado = await this.catedraticoService.asignarGradoCompletoACatedratico(
        idEmpleado,
        id_grado_seccion,
        obtenerInfoAutorBitacora(req),
      );
      res.status(200).send(resultado);
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: mensajeSeguro(err) });
    }
  }
  @route('/:idEmpleado/asignaciones/materia')
  @POST()
  @before(requierePermiso('asignaciones-docente', 'crear'))
  public async asignarMateriaATodosLosGrados(req: Request, res: Response) {
    try {
      const idEmpleado = parseInt(String(req.params.idEmpleado));
      const { id_materia } = req.body;
      const resultado = await this.catedraticoService.asignarMateriaATodosLosGradosACatedratico(
        idEmpleado,
        id_materia,
        obtenerInfoAutorBitacora(req),
      );
      res.status(200).send(resultado);
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: mensajeSeguro(err) });
    }
  }
}
