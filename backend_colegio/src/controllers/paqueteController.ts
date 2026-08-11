import { GET, PATCH, POST, PUT, route } from 'awilix-express';
import { PaqueteServiceInterface } from '../services/interfaces/paquete.service.interface';
import { Paquete } from '../services/repositories/domain/paquete';

@route('/paquetes')
export class PaqueteController {
  constructor(private paqueteService: PaqueteServiceInterface) {}
  @GET()
  public async obtenerPaquetes(req: any, res: any) {
    try {
      const paquetes = await this.paqueteService.obtenerPaquetes();
      res.status(200).send(paquetes);
    } catch (error) {
      res.status(500).send('Error al obtener los paquetes');
    }
  }
  @route('/:id')
  @GET()
  public async obtenerPaquetePorId(req: any, res: any) {
    try {
      const id = parseInt(req.params.id);
      const paquete = await this.paqueteService.obtenerPaquetePorId(id);
      if (paquete) {
        res.status(200).send(paquete);
      } else if (paquete === null) {
        res.status(404).send({ message: 'Paquete no encontrado' });
      }
    } catch (error) {
      res.status(500).send('Error al obtener el paquete');
    }
  }
  @POST()
  public async crearPaquete(req: any, res: any) {
    try {
      const { id_grado, nombre, descripcion } = req.body;
      const id = await this.paqueteService.crearPaquete({ id_grado, nombre, descripcion } as Paquete);
      res.status(201).send({ id_paquete: id, message: 'Paquete creado exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: err.message });
    }
  }
  @route('/:id')
  @PATCH()
  public async actualizarPaquete(req: any, res: any) {
    try {
      const id = parseInt(req.params.id);
      const { id_grado, nombre, descripcion } = req.body;
      await this.paqueteService.actualizarPaquete(id, { id_grado, nombre, descripcion } as Paquete);
      res.status(200).send({ message: 'Paquete actualizado exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: err.message });
    }
  }
  @route('/:id/estado')
  @PATCH()
  public async actualizarEstadoPaquete(req: any, res: any) {
    try {
      const id = parseInt(req.params.id);
      const { activo } = req.body;
      if (activo) {
        await this.paqueteService.activarPaquete(id);
        res.status(200).send({ message: 'Paquete activado exitosamente' });
      } else {
        await this.paqueteService.desactivarPaquete(id);
        res.status(200).send({ message: 'Paquete desactivado exitosamente' });
      }
    } catch (error) {
      res.status(500).send('Error al actualizar el estado del paquete');
    }
  }
  @route('/:id/libros')
  @GET()
  public async obtenerLibrosDePaquete(req: any, res: any) {
    try {
      const id = parseInt(req.params.id);
      const libros = await this.paqueteService.obtenerLibrosDePaquete(id);
      res.status(200).send(libros);
    } catch (error) {
      res.status(500).send('Error al obtener los libros del paquete');
    }
  }
  @route('/:id/libros/:idLibro')
  @PUT()
  public async asignarLibroAPaquete(req: any, res: any) {
    try {
      const id = parseInt(req.params.id);
      const idLibro = parseInt(req.params.idLibro);
      await this.paqueteService.asignarLibroAPaquete(id, idLibro);
      res.status(200).send({ message: 'Libro asignado correctamente al paquete' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: err.message });
    }
  }
  @route('/:id/libros/:idLibro/estado')
  @PATCH()
  public async desactivarLibroDePaquete(req: any, res: any) {
    try {
      const id = parseInt(req.params.id);
      const idLibro = parseInt(req.params.idLibro);
      await this.paqueteService.desactivarLibroDePaquete(id, idLibro);
      res.status(200).send({ message: 'Libro desactivado correctamente del paquete' });
    } catch (error) {
      res.status(500).send('Error al desactivar el libro del paquete');
    }
  }
}
