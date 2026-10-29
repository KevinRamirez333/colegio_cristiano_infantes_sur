import { Request, Response } from 'express';
import { GET, PATCH, POST, before, route } from 'awilix-express';
import { SeccionServiceInterface } from '../services/interfaces/seccion.service.interface';
import { Seccion } from '../services/repositories/domain/seccion';
import { requierePermiso } from '../services/middlewares/autorizacion.middleware';
import { mensajeSeguro } from '../common/utils/mensajeSeguro';
import { obtenerInfoAutorBitacora } from '../common/utils/bitacora/obtenerInfoAutorBitacora';

@route('/secciones')
export class SeccionController {
  constructor(private seccionService: SeccionServiceInterface) {}
  @GET()
  @before(requierePermiso('secciones', 'ver'))
  public async obtenerSecciones(req: Request, res: Response) {
    try {
      const secciones = await this.seccionService.obtenerSecciones();
      res.status(200).send(secciones);
    } catch (error) {
      res.status(500).send('Error al obtener las secciones');
    }
  }
  // Ruta literal antes de "/:id" para que Express no la confunda con un id.
  // La usa el modal de asignación de secciones a un grado: basta con tener permiso de
  // "ver" en esa pantalla, no hace falta el de secciones.
  @route('/selector')
  @GET()
  @before(requierePermiso(['secciones', 'ver'], ['Asignacion-Secciones', 'ver']))
  public async obtenerSeccionesSelector(req: Request, res: Response) {
    try {
      const secciones = await this.seccionService.obtenerSeccionesSelector();
      res.status(200).send(secciones);
    } catch (error) {
      res.status(500).send('Error al obtener las secciones');
    }
  }
  @route('/:id')
  @GET()
  @before(requierePermiso('secciones', 'ver'))
  public async obtenerSeccionPorId(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const seccion = await this.seccionService.obtenerSeccionPorId(id);
      if (seccion) {
        res.status(200).send(seccion);
      } else if (seccion === null) {
        res.status(404).send({ message: 'Sección no encontrada' });
      }
    } catch (error) {
      res.status(500).send('Error al obtener la sección');
    }
  }
  @POST()
  @before(requierePermiso('secciones', 'crear'))
  public async crearSeccion(req: Request, res: Response) {
    try {
      const { nombre } = req.body;
      const id = await this.seccionService.crearSeccion({ nombre } as Seccion, obtenerInfoAutorBitacora(req));
      res.status(201).send({ id_seccion: id, message: 'Sección creada exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: mensajeSeguro(err) });
    }
  }
  @route('/:id')
  @PATCH()
  @before(requierePermiso('secciones', 'editar'))
  public async actualizarSeccion(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const { nombre } = req.body;
      await this.seccionService.actualizarSeccion(id, { nombre } as Seccion, obtenerInfoAutorBitacora(req));
      res.status(200).send({ message: 'Sección actualizada exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: mensajeSeguro(err) });
    }
  }
  @route('/:id/estado')
  @PATCH()
  @before(requierePermiso('secciones', (req: Request) => (req.body.activo ? 'activar' : 'desactivar')))
  public async actualizarEstadoSeccion(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const { activo, motivo } = req.body;
      if (activo) {
        await this.seccionService.activarSeccion(id, obtenerInfoAutorBitacora(req));
        res.status(200).send({ message: 'Sección activada exitosamente' });
      } else {
        await this.seccionService.desactivarSeccion(id, obtenerInfoAutorBitacora(req), motivo);
        res.status(200).send({ message: 'Sección desactivada exitosamente' });
      }
    } catch (error) {
      res.status(400).send({ message: mensajeSeguro(error, 'Error al actualizar el estado de la sección') });
    }
  }
}
