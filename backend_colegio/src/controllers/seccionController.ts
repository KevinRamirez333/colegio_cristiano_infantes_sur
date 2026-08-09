import { GET, PATCH, POST, route } from 'awilix-express';
import { SeccionServiceInterface } from '../services/interfaces/seccion.service.interface';
import { Seccion } from '../services/repositories/domain/seccion';

@route('/secciones')
export class SeccionController {
  constructor(private seccionService: SeccionServiceInterface) {}
  @GET()
  public async obtenerSecciones(req: any, res: any) {
    try {
      const secciones = await this.seccionService.obtenerSecciones();
      res.status(200).send(secciones);
    } catch (error) {
      res.status(500).send('Error al obtener las secciones');
    }
  }
  @route('/:id')
  @GET()
  public async obtenerSeccionPorId(req: any, res: any) {
    try {
      const id = parseInt(req.params.id);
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
  public async crearSeccion(req: any, res: any) {
    try {
      const { id_grado, nombre, capacidad } = req.body;
      const id = await this.seccionService.crearSeccion({
        id_grado,
        nombre,
        capacidad,
      } as Seccion);
      res.status(201).send({ id_seccion: id, message: 'Sección creada exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: err.message });
    }
  }
  @route('/:id')
  @PATCH()
  public async actualizarSeccion(req: any, res: any) {
    try {
      const id = parseInt(req.params.id);
      const { id_grado, nombre, capacidad } = req.body;
      await this.seccionService.actualizarSeccion(id, {
        id_grado,
        nombre,
        capacidad,
      } as Seccion);
      res.status(200).send({ message: 'Sección actualizada exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: err.message });
    }
  }
  @route('/:id/estado')
  @PATCH()
  public async actualizarEstadoSeccion(req: any, res: any) {
    try {
      const id = parseInt(req.params.id);
      const { activo } = req.body;
      if (activo) {
        await this.seccionService.activarSeccion(id);
        res.status(200).send({ message: 'Sección activada exitosamente' });
      } else {
        await this.seccionService.desactivarSeccion(id);
        res.status(200).send({ message: 'Sección desactivada exitosamente' });
      }
    } catch (error) {
      res.status(500).send('Error al actualizar el estado de la sección');
    }
  }
}
